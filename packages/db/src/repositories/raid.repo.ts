import { newId, ROLE, type FactionId, type MemberId, type RaidId } from '@wo/contracts';
import { computeLootDice } from '@wo/rules';
import { and, asc, desc, eq } from 'drizzle-orm';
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
import type { CommitContext } from '#tx';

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

async function ensureActiveRaid(tx: DbTransaction, campaignId: string, cycleNumber = 1) {
  const rows = await tx
    .select()
    .from(raids)
    .where(eq(raids.campaignId, campaignId))
    .orderBy(desc(raids.createdAt));
  if (rows[0]) {
    return rows[0];
  }
  const id = newId<RaidId>();
  const [inserted] = await tx
    .insert(raids)
    .values({
      id,
      campaignId,
      cycleNumber,
      goal: 'Acquire materials for a room',
      planKey: 'stealth',
      goodLootSources: 1,
      status: 'planning',
    })
    .returning();
  return inserted!;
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
  const voteRows = currentRaid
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

/** Patch planning fields or launch status on the campaign's active raid and emit raid.planned. */
export async function updateRaidPlan(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  patch: {
    targetFactionId?: string;
    goal?: string;
    planKey?: string;
    goodLootSources?: number;
    status?: 'planning' | 'active';
  }
): Promise<void> {
  const raid = await ensureActiveRaid(commitCtx.tx, campaignId);
  const nextTarget = patch.targetFactionId ?? raid.targetFactionId;
  const nextGoal = patch.goal ?? raid.goal;
  const nextPlan = patch.planKey ?? raid.planKey;
  const nextGoodLoot = patch.goodLootSources ?? raid.goodLootSources;

  await commitCtx.tx.update(raids).set(patch).where(eq(raids.id, raid.id));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'raid.planned',
    visibility: 'all',
    payload: {
      raidId: raid.id as RaidId,
      targetFactionId: (nextTarget as FactionId | null) ?? null,
      goal: nextGoal,
      planKey: nextPlan,
      goodLootSources: nextGoodLoot,
    },
  });
}

/** Resolve the active raid, compute loot dice, and emit raid.resolved. */
export async function resolveRaid(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  input: { adventurersTakenOut: number; goodLootGrabbed: number }
): Promise<void> {
  const raid = await ensureActiveRaid(commitCtx.tx, campaignId);
  const breakdown = computeLootDice({
    dungeonTier: 2,
    targetFactionTier: 3,
    goodLootSources: input.goodLootGrabbed,
    adventurersTakenOut: input.adventurersTakenOut,
  });
  await commitCtx.tx
    .update(raids)
    .set({
      status: 'resolved',
      lootDice: breakdown.total,
      adventurersTakenOut: input.adventurersTakenOut,
      setupCompleted: true,
    })
    .where(eq(raids.id, raid.id));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'raid.resolved',
    visibility: 'all',
    payload: {
      raidId: raid.id as RaidId,
      lootDice: breakdown.total,
      adventurersTakenOut: input.adventurersTakenOut,
      goodLootGrabbed: input.goodLootGrabbed,
    },
  });
}

/** Upsert a player's raid target/plan vote and emit raid.vote_cast. */
export async function castRaidVote(
  commitCtx: CommitContext,
  campaignId: string,
  memberId: string,
  input: { raidId: string; targetFactionId?: string; planKey?: string }
): Promise<void> {
  const existing = await commitCtx.tx
    .select()
    .from(raidVotes)
    .where(and(eq(raidVotes.raidId, input.raidId), eq(raidVotes.memberId, memberId)));
  if (existing[0]) {
    await commitCtx.tx
      .update(raidVotes)
      .set({
        targetFactionId: input.targetFactionId || null,
        planKey: input.planKey || null,
      })
      .where(eq(raidVotes.id, existing[0].id));
  } else {
    await commitCtx.tx.insert(raidVotes).values({
      id: newId(),
      raidId: input.raidId,
      memberId,
      targetFactionId: input.targetFactionId || null,
      planKey: input.planKey || null,
      locked: false,
    });
  }
  await commitCtx.writeEvent(campaignId, memberId, {
    type: 'raid.vote_cast',
    visibility: 'all',
    payload: {
      raidId: input.raidId as RaidId,
      memberId: memberId as MemberId,
      targetFactionId: (input.targetFactionId as FactionId) || null,
      planKey: input.planKey || null,
      locked: false,
    },
  });
}

/** Lock or unlock a player's raid vote and emit raid.vote_cast. */
export async function lockRaidVote(
  commitCtx: CommitContext,
  campaignId: string,
  memberId: string,
  input: { raidId: string; locked: boolean }
): Promise<void> {
  const existing = await commitCtx.tx
    .select()
    .from(raidVotes)
    .where(and(eq(raidVotes.raidId, input.raidId), eq(raidVotes.memberId, memberId)));
  if (existing[0]) {
    await commitCtx.tx
      .update(raidVotes)
      .set({ locked: input.locked })
      .where(eq(raidVotes.id, existing[0].id));
  } else {
    await commitCtx.tx.insert(raidVotes).values({
      id: newId(),
      raidId: input.raidId,
      memberId,
      locked: input.locked,
    });
  }
  await commitCtx.writeEvent(campaignId, memberId, {
    type: 'raid.vote_cast',
    visibility: 'all',
    payload: {
      raidId: input.raidId as RaidId,
      memberId: memberId as MemberId,
      targetFactionId: (existing[0]?.targetFactionId as FactionId | null) ?? null,
      planKey: existing[0]?.planKey ?? null,
      locked: input.locked,
    },
  });
}
