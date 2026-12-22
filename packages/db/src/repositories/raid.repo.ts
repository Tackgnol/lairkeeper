import { newId, ROLE, type FactionId, type MemberId, type RaidId } from '@wo/contracts';
import { computeLootDice } from '@wo/rules';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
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

async function findLatestRaid(tx: DbTransaction, campaignId: string) {
  const [latest] = await tx
    .select()
    .from(raids)
    .where(eq(raids.campaignId, campaignId))
    .orderBy(desc(raids.createdAt))
    .limit(1);
  return latest ?? null;
}

/** Return the unresolved raid, opening a fresh one for the current cycle when the last was resolved. */
async function openRaid(turn: CampaignTurn) {
  const campaign = await turn.lockCampaign();
  const latest = await findLatestRaid(turn.tx, turn.campaignId);
  if (latest && latest.status !== 'resolved') {
    return { campaign, raid: latest };
  }
  const [raid] = await turn.tx
    .insert(raids)
    .values({
      id: newId<RaidId>(),
      campaignId: turn.campaignId,
      cycleNumber: campaign.cycleNumber,
      setupCompleted: latest?.setupCompleted ?? false,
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

  const [factionRows, clockRows, raidRows, planRows, goalRows, memberRows, charRows] =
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
      db
        .select()
        .from(raids)
        .where(eq(raids.campaignId, campaignId))
        .orderBy(desc(raids.createdAt)),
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
        .where(eq(characters.campaignId, campaignId)),
    ]);

  const currentRaid = raidRows[0] ?? null;
  const voteRows = currentRaid && currentRaid.status !== 'resolved'
    ? await db.select().from(raidVotes).where(eq(raidVotes.raidId, currentRaid.id))
    : [];

  const clockByFaction = new Map(
    clockRows.filter((c) => c.factionId !== null).map((c) => [c.factionId!, c])
  );
  const charByMember = new Map(charRows.map((c) => [c.memberId, c]));

  return {
    campaign: campaignRow,
    raid: currentRaid,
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

/** Patch planning fields or launch status on the open raid and emit raid.planned. */
export async function updateRaidPlan(
  turn: CampaignTurn,
  patch: {
    targetFactionId?: string;
    goal?: string;
    planKey?: string;
    goodLootSources?: number;
    status?: 'planning' | 'active';
  }
): Promise<void> {
  const { raid } = await openRaid(turn);
  if (patch.targetFactionId) {
    await turn.require(factions, patch.targetFactionId);
  }
  const next = { ...raid, ...patch };

  await turn.tx.update(raids).set(patch).where(eq(raids.id, raid.id));
  await turn.emit({
    type: 'raid.planned',
    visibility: 'all',
    payload: {
      raidId: raid.id as RaidId,
      targetFactionId: next.targetFactionId as FactionId | null,
      goal: next.goal,
      planKey: next.planKey,
      goodLootSources: next.goodLootSources,
    },
  });
}

/** Resolve the open raid, computing loot dice from the real dungeon and target tiers. */
export async function resolveRaid(
  turn: CampaignTurn,
  input: { adventurersTakenOut: number; goodLootGrabbed: number }
): Promise<void> {
  const { campaign, raid } = await openRaid(turn);
  if (!raid.targetFactionId) {
    throw new RuleRefusedError(
      'raidNeedsTarget',
      'targetFactionId',
      'Choose a target before resolving the raid'
    );
  }
  const target = await turn.require(factions, raid.targetFactionId);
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
      setupCompleted: true,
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
    },
  });
}

/** Write the acting member's vote on the open raid and emit raid.vote_cast. */
async function saveVote(
  turn: CampaignTurn,
  change: { locked: boolean } | { targetFactionId: string | null; planKey: string | null }
): Promise<void> {
  const memberId = turn.actor.memberId;
  if (!memberId) {
    throw new NotFoundError('Only campaign members can vote');
  }
  const { raid } = await openRaid(turn);
  const [existing] = await turn.tx
    .select()
    .from(raidVotes)
    .where(and(eq(raidVotes.raidId, raid.id), eq(raidVotes.memberId, memberId)));
  if (existing?.locked && !('locked' in change)) {
    throw new RuleRefusedError('raidVoteLocked', 'planKey', 'Unlock your vote before changing it');
  }
  const [vote] = await turn.tx
    .insert(raidVotes)
    .values({ id: newId(), raidId: raid.id, memberId, ...change })
    .onConflictDoUpdate({ target: [raidVotes.raidId, raidVotes.memberId], set: change })
    .returning();
  await turn.emit({
    type: 'raid.vote_cast',
    visibility: 'all',
    payload: {
      raidId: raid.id as RaidId,
      memberId: memberId as MemberId,
      targetFactionId: vote!.targetFactionId as FactionId | null,
      planKey: vote!.planKey,
      locked: vote!.locked,
    },
  });
}

/** Cast or change the acting member's vote; refused while that vote is locked. */
export async function castRaidVote(
  turn: CampaignTurn,
  input: { targetFactionId?: string; planKey?: string }
): Promise<void> {
  if (input.targetFactionId) {
    await turn.require(factions, input.targetFactionId);
  }
  await saveVote(turn, {
    targetFactionId: input.targetFactionId || null,
    planKey: input.planKey || null,
  });
}

/** Lock or unlock the acting member's vote. */
export async function lockRaidVote(turn: CampaignTurn, locked: boolean): Promise<void> {
  await saveVote(turn, { locked });
}
