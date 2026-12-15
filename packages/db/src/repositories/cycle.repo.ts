import type { RollResult } from '@wo/contracts';
import { advanceStep, recovery, revertStep, type RollPoolFn } from '@wo/rules';
import { and, asc, eq, inArray } from 'drizzle-orm';
import type { Database } from '#client';
import {
  campaigns,
  characterAbilities,
  characters,
  clocks,
  dungeonFeatures,
  dungeonRooms,
  masterPlanSteps,
  pocketedFallouts,
  refDowntimeActivities,
} from '#schema';
import type { CommitContext } from '#tx';

/** Load all data required for the Cycle of Play screen (WO-061). */
export async function getCycle(db: Database, campaignId: string, includeGmOnly: boolean) {
  const [campaignRow] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId));
  if (!campaignRow) {
    return null;
  }

  const clockWhere = includeGmOnly
    ? eq(clocks.campaignScopeId, campaignId)
    : and(eq(clocks.campaignScopeId, campaignId), eq(clocks.gmOnly, false));

  const [characterRows, clockRows, planRows, pocketRows, downtimeRows] = await Promise.all([
    db
      .select()
      .from(characters)
      .where(eq(characters.campaignId, campaignId))
      .orderBy(asc(characters.createdAt)),
    db.select().from(clocks).where(clockWhere),
    db
      .select()
      .from(masterPlanSteps)
      .where(eq(masterPlanSteps.campaignId, campaignId))
      .orderBy(asc(masterPlanSteps.position)),
    includeGmOnly
      ? db.select().from(pocketedFallouts).where(eq(pocketedFallouts.campaignId, campaignId))
      : Promise.resolve([]),
    db.select().from(refDowntimeActivities).orderBy(asc(refDowntimeActivities.key)),
  ]);

  return {
    campaign: campaignRow,
    characters: characterRows,
    clocks: clockRows,
    masterPlan: planRows,
    pocketed: pocketRows,
    downtimeActivities: downtimeRows,
  };
}

export type CycleScreenData = NonNullable<Awaited<ReturnType<typeof getCycle>>>;

/** Advance the campaign cycle by one step, applying full recovery when wrapping to step 0. */
export async function advanceCampaignCycleStep(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null
): Promise<void> {
  const [camp] = await commitCtx.tx
    .select()
    .from(campaigns)
    .where(eq(campaigns.id, campaignId));
  if (!camp) {
    return;
  }
  const next = advanceStep({
    cycleNumber: camp.cycleNumber,
    step: camp.currentCycleStep,
  });

  let summary: string[] | undefined;
  if (next.step === 0) {
    const [chars, rooms, features] = await Promise.all([
      commitCtx.tx.select().from(characters).where(eq(characters.campaignId, campaignId)),
      commitCtx.tx.select().from(dungeonRooms).where(eq(dungeonRooms.campaignId, campaignId)),
      commitCtx.tx
        .select()
        .from(dungeonFeatures)
        .where(eq(dungeonFeatures.campaignId, campaignId)),
    ]);

    const changes = recovery({
      characters: chars.map((ch) => ({
        id: ch.id,
        name: ch.name,
        stress: ch.stress,
        shockedAttribute: ch.shockedAttribute,
        bloodied: ch.bloodied,
        usedSupplyCount: ch.supply.filter((s) => s.used).length,
        usedDefensesCount: 0,
        expendedAbilities: [],
      })),
      rooms: rooms.map((r) => ({
        id: r.id,
        name: r.name,
        isCreatureLair: r.roomKey === 'creature_lair',
        hasCreature: features.some((f) => f.roomId === r.id && f.kind === 'creature'),
        tier: r.tier,
        expendedOncePerCycle: r.expendedOncePerCycle,
      })),
    });

    await commitCtx.tx
      .update(characters)
      .set({ stress: 0, feral: false, shockedAttribute: null, bloodied: false })
      .where(eq(characters.campaignId, campaignId));
    await commitCtx.tx
      .update(dungeonRooms)
      .set({ expendedOncePerCycle: false })
      .where(eq(dungeonRooms.campaignId, campaignId));
    if (chars.length > 0) {
      await commitCtx.tx
        .update(characterAbilities)
        .set({ expended: false })
        .where(inArray(characterAbilities.characterId, chars.map((ch) => ch.id)));
    }

    summary = [
      `Stress, shock and bloodied cleared on ${changes.clearedCharacterIds.length} wicked ones.`,
      `${changes.refreshedSupplySlots} supply slots refreshed.`,
    ];
  }

  await commitCtx.tx
    .update(campaigns)
    .set({
      cycleNumber: next.cycleNumber,
      currentCycleStep: next.step,
      ...(summary ? { lastRecoverySummary: summary } : {}),
    })
    .where(eq(campaigns.id, campaignId));

  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'cycle.step_advanced',
    visibility: 'all',
    payload: { cycleNumber: next.cycleNumber, step: next.step, recoverySummary: summary },
  });
}

/** Revert the campaign cycle by one step. */
export async function revertCampaignCycleStep(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null
): Promise<void> {
  const [camp] = await commitCtx.tx
    .select()
    .from(campaigns)
    .where(eq(campaigns.id, campaignId));
  if (!camp) {
    return;
  }
  const prev = revertStep({
    cycleNumber: camp.cycleNumber,
    step: camp.currentCycleStep,
  });
  await commitCtx.tx
    .update(campaigns)
    .set({ cycleNumber: prev.cycleNumber, currentCycleStep: prev.step })
    .where(eq(campaigns.id, campaignId));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'cycle.step_reverted',
    visibility: 'all',
    payload: { cycleNumber: prev.cycleNumber, step: prev.step },
  });
}

/** Roll the imps' downtime pool (dungeon tier dice) and log the roll.made event. */
export async function rollCampaignImps(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  roll: RollPoolFn
): Promise<RollResult> {
  const [camp] = await commitCtx.tx
    .select({ dungeonTier: campaigns.dungeonTier })
    .from(campaigns)
    .where(eq(campaigns.id, campaignId));
  const pool = camp?.dungeonTier ?? 1;
  const result = await roll(pool);
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'roll.made',
    visibility: 'all',
    payload: {
      actorName: 'The Imps',
      purpose: 'imps',
      label: 'Imps downtime',
      pool,
      mode: 'app',
      result,
    },
  });
  return result;
}
