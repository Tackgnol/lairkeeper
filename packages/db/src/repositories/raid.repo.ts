import {
  newId,
  RAID_KIND,
  ROLE,
  type FactionId,
  type MemberId,
  type RaidId,
  type RaidKind,
} from '@wo/contracts';
import { canPillage, computeLootDice, dungeonTierAfterPillage, MAX_DUNGEON_TIER } from '@wo/rules';
import { and, asc, desc, eq, ne, or, sql } from 'drizzle-orm';
import type { Database, DbTransaction } from '#client';
import {
  campaigns,
  characters,
  clocks,
  factions,
  members,
  raidVotes,
  raids,
  refRaidGoals,
  refRaidPlans,
} from '#schema';
import { NotFoundError, RuleRefusedError, type CampaignTurn } from '#tx';
import { activeInCampaign } from '#repositories/character.repo';

const raidFactionColumns = {
  id: factions.id,
  campaignId: factions.campaignId,
  key: factions.key,
  name: factions.name,
  shortName: factions.shortName,
  alignment: factions.alignment,
  stance: factions.stance,
  tier: factions.tier,
  mapX: factions.mapX,
  mapY: factions.mapY,
} as const;

async function findOpenRaid(db: Database | DbTransaction, campaignId: string) {
  const [open] = await db
    .select()
    .from(raids)
    .where(and(eq(raids.campaignId, campaignId), ne(raids.status, 'resolved')))
    .orderBy(desc(raids.createdAt))
    .limit(1);
  return open ?? null;
}

/** Return whether a successful setup raid is waiting for its pillage; any pillage attempt uses it up. */
async function isSetupReady(db: Database | DbTransaction, campaignId: string): Promise<boolean> {
  const [latest] = await db
    .select({ kind: raids.kind })
    .from(raids)
    .where(
      and(
        eq(raids.campaignId, campaignId),
        eq(raids.status, 'resolved'),
        or(
          eq(raids.kind, RAID_KIND.Pillage),
          and(eq(raids.kind, RAID_KIND.Setup), eq(raids.succeeded, true))
        )
      )
    )
    .orderBy(desc(raids.createdAt))
    .limit(1);
  return latest?.kind === RAID_KIND.Setup;
}

/** Return the unresolved raid, opening a fresh one for the current cycle when the last was resolved. */
async function ensureOpenRaid(turn: CampaignTurn) {
  const campaign = await turn.lockCampaign();
  const openRaid = await findOpenRaid(turn.tx, turn.campaignId);
  if (openRaid) {
    return { campaign, raid: openRaid };
  }
  const [raid] = await turn.tx
    .insert(raids)
    .values({
      id: newId<RaidId>(),
      campaignId: turn.campaignId,
      cycleNumber: campaign.cycleNumber,
      // The column default is the transaction start, which can predate a raid committed while waiting for the lock.
      createdAt: sql`clock_timestamp()`,
    })
    .returning();
  return { campaign, raid: raid! };
}

/** Load all data required for Plan a Raid (WO-063) and Raid Vote (WO-072), excluding GM-only faction notes. */
export async function getRaidBoard(db: Database, campaignId: string) {
  const [campaignRow] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId));
  if (!campaignRow) {
    return null;
  }

  const [factionRows, clockRows, openRaid, setupReady, planRows, goalRows, memberRows, charRows] =
    await Promise.all([
      db
        .select(raidFactionColumns)
        .from(factions)
        .where(eq(factions.campaignId, campaignId))
        .orderBy(desc(factions.tier), asc(factions.name)),
      db
        .select()
        .from(clocks)
        .where(and(eq(clocks.campaignScopeId, campaignId), eq(clocks.gmOnly, false))),
      findOpenRaid(db, campaignId),
      isSetupReady(db, campaignId),
      db.select().from(refRaidPlans).orderBy(asc(refRaidPlans.key)),
      db.select().from(refRaidGoals).orderBy(asc(refRaidGoals.key)),
      db
        .select({ id: members.id, role: members.role })
        .from(members)
        .where(eq(members.campaignId, campaignId)),
      db
        .select({
          memberId: characters.memberId,
          name: characters.name,
          portraitFile: characters.portraitFile,
        })
        .from(characters)
        .where(activeInCampaign(campaignId)),
    ]);

  const voteRows = openRaid
    ? await db.select().from(raidVotes).where(eq(raidVotes.raidId, openRaid.id))
    : [];

  const clockByFaction = new Map(
    clockRows.filter((c) => c.factionId !== null).map((c) => [c.factionId!, c])
  );
  const charByMember = new Map(charRows.map((c) => [c.memberId, c]));

  return {
    campaign: campaignRow,
    openRaid,
    setupReady,
    factions: factionRows.map((f) => ({
      ...f,
      clock: clockByFaction.get(f.id) ?? null,
    })),
    votes: voteRows.map((v) => ({
      ...v,
      displayName: charByMember.get(v.memberId)?.name ?? 'Player',
      portraitFile: charByMember.get(v.memberId)?.portraitFile ?? 'pc-vex.png',
    })),
    plans: planRows,
    goals: goalRows,
    playerCount: memberRows.filter((m) => m.role === ROLE.Player).length || charRows.length,
  };
}

export type RaidBoardData = NonNullable<Awaited<ReturnType<typeof getRaidBoard>>>;

async function requireSetup(turn: CampaignTurn): Promise<void> {
  if (!(await isSetupReady(turn.tx, turn.campaignId))) {
    throw new RuleRefusedError('pillageNeedsSetup', 'kind', 'A pillage needs a setup raid first');
  }
}

async function requireTarget(turn: CampaignTurn, targetFactionId: string | null) {
  if (!targetFactionId) {
    throw new RuleRefusedError('raidNeedsTarget', 'targetFactionId', 'Choose a target first');
  }
  return turn.require(factions, targetFactionId);
}

/** Refuse a pillage with no setup raid waiting or too low a target; other kinds always pass. */
async function requireKindAllowed(
  turn: CampaignTurn,
  kind: RaidKind,
  dungeonTier: number,
  targetTier: number
): Promise<void> {
  if (kind !== RAID_KIND.Pillage) {
    return;
  }
  await requireSetup(turn);
  if (!canPillage(dungeonTier, targetTier, true)) {
    throw new RuleRefusedError(
      'pillageNeedsHigherTier',
      'targetFactionId',
      'A pillage needs a target above the dungeon tier'
    );
  }
}

/** Patch planning fields or launch status on the open raid and emit raid.planned. */
export async function updateRaidPlan(
  turn: CampaignTurn,
  patch: {
    kind?: RaidKind;
    targetFactionId?: string;
    goal?: string;
    planKey?: string;
    goodLootSources?: number;
    status?: 'planning' | 'active';
  }
): Promise<void> {
  const { campaign, raid } = await ensureOpenRaid(turn);
  if (patch.kind && patch.kind !== raid.kind && raid.status === 'active') {
    throw new RuleRefusedError('raidAlreadySetOut', 'kind', 'The raid has already set out');
  }
  if (patch.kind === RAID_KIND.Pillage) {
    await requireSetup(turn);
  }
  if (patch.targetFactionId) {
    await turn.require(factions, patch.targetFactionId);
  }
  const next = { ...raid, ...patch };
  if (next.status === 'active' && (patch.status || patch.targetFactionId)) {
    const target = await requireTarget(turn, next.targetFactionId);
    await requireKindAllowed(turn, next.kind, campaign.dungeonTier, target.tier);
  }

  await turn.tx.update(raids).set(patch).where(eq(raids.id, raid.id));
  await turn.emit({
    type: 'raid.planned',
    visibility: 'all',
    payload: {
      raidId: raid.id as RaidId,
      kind: next.kind,
      targetFactionId: next.targetFactionId as FactionId | null,
      goal: next.goal,
      planKey: next.planKey,
      goodLootSources: next.goodLootSources,
    },
  });
}

/** Resolve the open raid with its real loot dice; a successful pillage drops the target a tier. */
export async function resolveRaid(
  turn: CampaignTurn,
  input: { adventurersTakenOut: number; goodLootGrabbed: number; succeeded: boolean }
): Promise<void> {
  const { campaign, raid } = await ensureOpenRaid(turn);
  const target = await requireTarget(turn, raid.targetFactionId);
  // A raid that has set out was allowed then; the dungeon tier rising since must not strand it.
  if (raid.status !== 'active') {
    await requireKindAllowed(turn, raid.kind, campaign.dungeonTier, target.tier);
  }
  const pillaged = raid.kind === RAID_KIND.Pillage && input.succeeded;
  const { total: lootDice } = computeLootDice({
    dungeonTier: campaign.dungeonTier,
    targetFactionTier: target.tier,
    goodLootSources: input.goodLootGrabbed,
    adventurersTakenOut: input.adventurersTakenOut,
  });
  await turn.tx
    .update(raids)
    .set({
      status: 'resolved',
      lootDice,
      adventurersTakenOut: input.adventurersTakenOut,
      succeeded: input.succeeded,
      tierRaisePending:
        pillaged &&
        dungeonTierAfterPillage(campaign.dungeonTier, target.tier, true, true) >
          campaign.dungeonTier,
    })
    .where(eq(raids.id, raid.id));
  await turn.emit({
    type: 'raid.resolved',
    visibility: 'all',
    payload: {
      raidId: raid.id as RaidId,
      lootDice,
      adventurersTakenOut: input.adventurersTakenOut,
      goodLootGrabbed: input.goodLootGrabbed,
      kind: raid.kind,
      succeeded: input.succeeded,
    },
  });
  if (pillaged) {
    const tier = target.tier - 1;
    await turn.tx.update(factions).set({ tier }).where(eq(factions.id, target.id));
    await turn.emit({
      type: 'faction.tier_changed',
      visibility: 'all',
      payload: { factionId: target.id as FactionId, tier },
    });
  }
}

/** Return the dungeon tier after every waiting pillage is counted, and mark them counted. */
export async function claimPillageTier(turn: CampaignTurn, dungeonTier: number): Promise<number> {
  const claimed = await turn.tx
    .update(raids)
    .set({ tierRaisePending: false })
    .where(and(eq(raids.campaignId, turn.campaignId), eq(raids.tierRaisePending, true)))
    .returning({ id: raids.id });
  return Math.min(MAX_DUNGEON_TIER, dungeonTier + claimed.length);
}

/** Return the acting member's id, refusing anyone who cannot vote right now. */
async function requireVoter(turn: CampaignTurn): Promise<string> {
  if (!turn.actor.memberId) {
    throw new NotFoundError('Only campaign members can vote');
  }
  const campaign = await turn.lockCampaign();
  if (!campaign.playersVoteOnRaids) {
    throw new RuleRefusedError('raidVotingOff', 'form', 'Raid voting is turned off');
  }
  return turn.actor.memberId;
}

async function emitVote(turn: CampaignTurn, vote: typeof raidVotes.$inferSelect): Promise<void> {
  await turn.emit({
    type: 'raid.vote_cast',
    visibility: 'all',
    payload: {
      raidId: vote.raidId as RaidId,
      memberId: vote.memberId as MemberId,
      targetFactionId: vote.targetFactionId as FactionId | null,
      planKey: vote.planKey,
      locked: vote.locked,
    },
  });
}

/** Save the acting member's vote, optionally locking it; refused while that vote is already locked. */
export async function castRaidVote(
  turn: CampaignTurn,
  input: { targetFactionId?: string; planKey?: string; locked?: boolean }
): Promise<void> {
  const memberId = await requireVoter(turn);
  if (!input.targetFactionId && !input.planKey) {
    throw new RuleRefusedError('raidVoteEmpty', 'planKey', 'Choose a target or a plan first');
  }
  if (input.targetFactionId) {
    await turn.require(factions, input.targetFactionId);
  }
  const { raid } = await ensureOpenRaid(turn);
  const [existing] = await turn.tx
    .select()
    .from(raidVotes)
    .where(and(eq(raidVotes.raidId, raid.id), eq(raidVotes.memberId, memberId)));
  if (existing?.locked) {
    throw new RuleRefusedError('raidVoteLocked', 'planKey', 'Unlock your vote before changing it');
  }
  const choice = {
    targetFactionId: input.targetFactionId || null,
    planKey: input.planKey || null,
    locked: input.locked ?? false,
  };
  const [vote] = await turn.tx
    .insert(raidVotes)
    .values({ id: newId(), raidId: raid.id, memberId, ...choice })
    .onConflictDoUpdate({ target: [raidVotes.raidId, raidVotes.memberId], set: choice })
    .returning();
  await emitVote(turn, vote!);
}

/** Unlock the acting member's vote on the open raid; does nothing when there is no vote to unlock. */
export async function unlockRaidVote(turn: CampaignTurn): Promise<void> {
  const memberId = await requireVoter(turn);
  const openRaid = await findOpenRaid(turn.tx, turn.campaignId);
  if (!openRaid) {
    return;
  }
  const [vote] = await turn.tx
    .update(raidVotes)
    .set({ locked: false })
    .where(and(eq(raidVotes.raidId, openRaid.id), eq(raidVotes.memberId, memberId)))
    .returning();
  if (vote) {
    await emitVote(turn, vote);
  }
}
