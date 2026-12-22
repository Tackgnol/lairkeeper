import type { RollResult } from '@wo/contracts';
import { advanceStep, cycleStepKeyAt, recovery, revertStep, type RollPoolFn } from '@wo/rules';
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
import type { CampaignTurn, CommitContext } from '#tx';
import { growDungeon } from '#repositories/dungeon.repo';
import { claimPillageTier } from '#repositories/raid.repo';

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

/** Advance the cycle one step: recover on reaching step 0, and grow the dungeon once a pillage's loot is counted. */
export async function advanceCampaignCycleStep(turn: CampaignTurn): Promise<void> {
  const { tx, campaignId } = turn;
  const camp = await turn.lockCampaign();
  const next = advanceStep({
    cycleNumber: camp.cycleNumber,
    step: camp.currentCycleStep,
  });

  let recovered: string[] | undefined;
  if (next.step === 0) {
    const [chars, rooms, features] = await Promise.all([
      tx.select().from(characters).where(eq(characters.campaignId, campaignId)),
      tx.select().from(dungeonRooms).where(eq(dungeonRooms.campaignId, campaignId)),
      tx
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

    await tx
      .update(characters)
      .set({ stress: 0, feral: false, shockedAttribute: null, bloodied: false })
      .where(eq(characters.campaignId, campaignId));
    await tx
      .update(dungeonRooms)
      .set({ expendedOncePerCycle: false })
      .where(eq(dungeonRooms.campaignId, campaignId));
    if (chars.length > 0) {
      await tx
        .update(characterAbilities)
        .set({ expended: false })
        .where(inArray(characterAbilities.characterId, chars.map((ch) => ch.id)));
    }

    recovered = [
      `Stress, shock and bloodied cleared on ${changes.clearedCharacterIds.length} wicked ones.`,
      `${changes.refreshedSupplySlots} supply slots refreshed.`,
    ];
  }

  const grown: string[] = [];
  if (cycleStepKeyAt(camp.currentCycleStep) === 'lurking.count_loot') {
    const tier = await claimPillageTier(turn, camp.dungeonTier);
    if (tier > camp.dungeonTier) {
      await growDungeon(turn, tier);
      grown.push(
        `The dungeon grew to tier ${tier} and gained a creature lair. GM: make a discovery roll (usually 2d) for it.`
      );
    }
  }

  await tx
    .update(campaigns)
    .set({
      cycleNumber: next.cycleNumber,
      currentCycleStep: next.step,
      lastRecoverySummary: [...(recovered ?? camp.lastRecoverySummary), ...grown],
    })
    .where(eq(campaigns.id, campaignId));

  await turn.emit({
    type: 'cycle.step_advanced',
    visibility: 'all',
    payload: { cycleNumber: next.cycleNumber, step: next.step, recoverySummary: recovered },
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
