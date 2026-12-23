import { CREATURE_LAIR, type RollResult } from '@wo/contracts';
import {
  advanceStep,
  cycleStepKeyAt,
  recovery,
  revertStep,
  type CallingState,
  type CyclePosition,
  type RollPoolFn,
} from '@wo/rules';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import type { Database } from '#client';
import {
  campaignEvents,
  campaigns,
  characterAbilities,
  characters,
  clocks,
  dungeonFeatures,
  dungeonRooms,
  factions,
  masterPlanSteps,
  pocketedFallouts,
  refDowntimeActivities,
} from '#schema';
import { RuleRefusedError, type CampaignTurn, type CommitContext } from '#tx';
import { attractCreature, growDungeon } from '#repositories/dungeon.repo';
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
    db
      .select({ clock: clocks, factionName: factions.shortName, factionTier: factions.tier })
      .from(clocks)
      .leftJoin(factions, eq(factions.id, clocks.factionId))
      .where(clockWhere)
      .orderBy(asc(clocks.id)),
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
    // A faction's tier changes in play, so its clock is described from the faction as it is now.
    clocks: clockRows.map(({ clock, factionName, factionTier }) =>
      factionName === null ? clock : { ...clock, subtitle: `${factionName}, tier ${factionTier}` }
    ),
    masterPlan: planRows,
    pocketed: pocketRows,
    downtimeActivities: downtimeRows,
  };
}

export type CycleScreenData = NonNullable<Awaited<ReturnType<typeof getCycle>>>;

/** Lock the campaign and refuse a step change sent from a screen showing another step. */
async function lockAtStep(turn: CampaignTurn, shown: CyclePosition) {
  const campaign = await turn.lockCampaign();
  if (campaign.cycleNumber !== shown.cycleNumber || campaign.currentCycleStep !== shown.step) {
    throw new RuleRefusedError('cycleStepStale', 'step', 'The cycle has already moved on');
  }
  return campaign;
}

function recoverCallingState(state: CallingState): CallingState {
  return state.calling === 'shaman'
    ? { ...state, spiritPowers: state.spiritPowers.map((p) => ({ ...p, usedThisCycle: false })) }
    : state;
}

/** Tell whether this cycle's recovery already ran, before the GM stepped back out of it. */
async function hasRecovered({ tx, campaignId }: CampaignTurn, cycleNumber: number) {
  const [earlier] = await tx
    .select({ id: campaignEvents.id })
    .from(campaignEvents)
    .where(
      and(
        eq(campaignEvents.campaignId, campaignId),
        eq(campaignEvents.type, 'cycle.step_advanced'),
        sql`${campaignEvents.payload} @> ${JSON.stringify({ cycleNumber, step: 0 })}::jsonb`
      )
    )
    .limit(1);
  return earlier !== undefined;
}

/** Apply the Recovery step and describe it. A repeat after stepping back attracts no second creature. */
async function recoverCampaign(turn: CampaignTurn, cycleNumber: number): Promise<string[]> {
  const { tx, campaignId } = turn;
  const [chars, rooms, creatures, isRepeat] = await Promise.all([
    tx.select().from(characters).where(eq(characters.campaignId, campaignId)),
    tx.select().from(dungeonRooms).where(eq(dungeonRooms.campaignId, campaignId)),
    tx
      .select({ roomId: dungeonFeatures.roomId })
      .from(dungeonFeatures)
      .where(and(eq(dungeonFeatures.campaignId, campaignId), eq(dungeonFeatures.kind, 'creature'))),
    hasRecovered(turn, cycleNumber),
  ]);
  const occupied = new Set(creatures.map((creature) => creature.roomId));
  const keepsStress = (ch: { callingKey: string }) => ch.callingKey === 'braineater';

  const changes = recovery({
    characters: chars.map((ch) => ({
      id: ch.id,
      name: ch.name,
      stress: ch.stress,
      shockedAttribute: ch.shockedAttribute,
      bloodied: ch.bloodied,
      usedSupplyCount: ch.supply.filter((slot) => slot.used).length,
      keepsStress: keepsStress(ch),
    })),
    rooms: rooms.map((room) => ({
      id: room.id,
      name: room.name,
      isCreatureLair: room.roomKey === CREATURE_LAIR.roomKey,
      hasCreature: occupied.has(room.id),
      isBuilding: room.isBuilding,
      tier: room.tier,
      expendedOncePerCycle: room.expendedOncePerCycle,
    })),
  });

  await Promise.all(
    chars.map((ch) =>
      tx
        .update(characters)
        .set({
          shockedAttribute: null,
          bloodied: false,
          supply: ch.supply.map((slot) => ({ ...slot, used: false })),
          callingState: recoverCallingState(ch.callingState),
          ...(!keepsStress(ch) && { stress: 0, feral: false }),
        })
        .where(eq(characters.id, ch.id))
    )
  );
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

  const summary = [
    `Stress, shock and bloodied cleared on ${changes.clearedCharacterIds.length} wicked ones.`,
    `${changes.refreshedSupplySlots} supply slots refreshed.`,
    'Once per cycle abilities and rooms are ready again.',
    ...chars
      .filter((ch) => keepsStress(ch) && !ch.dead)
      .map(
        (ch) =>
          `${ch.name} keeps ${ch.stress} stress until they feast. GM: mark them bloodied if they did not feast last cycle.`
      ),
  ];
  const lair = rooms.find((room) => room.id === changes.filledCreatureLairId);
  if (lair && !isRepeat) {
    await attractCreature(turn, lair);
    summary.push(`A tier ${lair.tier} creature moved into ${lair.name}. GM: decide what it is.`);
  }
  return summary;
}

/** Advance the cycle one step: recover on reaching step 0, and grow the dungeon once a pillage's loot is counted. */
export async function advanceCampaignCycleStep(
  turn: CampaignTurn,
  shown: CyclePosition
): Promise<void> {
  const { tx, campaignId } = turn;
  const camp = await lockAtStep(turn, shown);
  const next = advanceStep(shown);

  const recovered = next.step === 0 ? await recoverCampaign(turn, next.cycleNumber) : undefined;

  const grown: string[] = [];
  if (cycleStepKeyAt(camp.currentCycleStep) === 'lurking.count_loot') {
    const tier = await claimPillageTier(turn, camp.dungeonTier);
    for (let reached = camp.dungeonTier + 1; reached <= tier; reached++) {
      await growDungeon(turn, reached);
      grown.push(
        `The dungeon grew to tier ${reached} and gained a creature lair. GM: make a discovery roll (usually 2d) for it.`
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
  turn: CampaignTurn,
  shown: CyclePosition
): Promise<void> {
  await lockAtStep(turn, shown);
  const prev = revertStep(shown);
  await turn.tx
    .update(campaigns)
    .set({ cycleNumber: prev.cycleNumber, currentCycleStep: prev.step })
    .where(eq(campaigns.id, turn.campaignId));
  await turn.emit({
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
