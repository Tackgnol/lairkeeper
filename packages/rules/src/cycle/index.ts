import type { RollResult } from '@wo/contracts';
import { z } from 'zod';
import type { CallingState } from '#callings/callings.models';
import type {
  CyclePosition,
  CycleStepDef,
  LootCountOutcome,
  RecoveredCharacter,
  RecoveryCampaignSnapshot,
  RecoveryChanges,
  RecoveryCharacterSnapshot,
  RecoveryRoomSnapshot,
} from '#cycle/cycle.models';

export * from '#cycle/cycle.models';

export const CYCLE_STEPS = [
  { index: 0, phase: 'lurking', phaseOrder: 0, stepKey: 'recovery' },
  { index: 1, phase: 'lurking', phaseOrder: 0, stepKey: 'count_loot' },
  { index: 2, phase: 'lurking', phaseOrder: 0, stepKey: 'downtime' },
  { index: 3, phase: 'calamity', phaseOrder: 1, stepKey: 'review_dungeon' },
  { index: 4, phase: 'calamity', phaseOrder: 1, stepKey: 'roll_grumbling' },
  { index: 5, phase: 'calamity', phaseOrder: 1, stepKey: 'resolve_calamity' },
  { index: 6, phase: 'raiding', phaseOrder: 2, stepKey: 'goal_target' },
  { index: 7, phase: 'raiding', phaseOrder: 2, stepKey: 'choose_plan' },
  { index: 8, phase: 'raiding', phaseOrder: 2, stepKey: 'run_raid' },
  { index: 9, phase: 'blowback', phaseOrder: 3, stepKey: 'review_plan' },
  { index: 10, phase: 'blowback', phaseOrder: 3, stepKey: 'roll_blowback' },
  { index: 11, phase: 'blowback', phaseOrder: 3, stepKey: 'resolve_blowback' },
] as const satisfies readonly CycleStepDef[];

export type CycleStepKey =
  `${(typeof CYCLE_STEPS)[number]['phase']}.${(typeof CYCLE_STEPS)[number]['stepKey']}`;

export const CYCLE_STEP_KEYS = CYCLE_STEPS.map(
  (s) => `${s.phase}.${s.stepKey}` as CycleStepKey
) as [CycleStepKey, ...CycleStepKey[]];

export const cycleStepKeySchema = z.enum(CYCLE_STEP_KEYS);

/** Map a 0..11 campaign cycle step index to its canonical CycleStepKey. */
export function cycleStepKeyAt(stepIndex: number): CycleStepKey {
  return CYCLE_STEP_KEYS[stepIndex] ?? CYCLE_STEP_KEYS[0];
}

/** Advance one step through the 12-step cycle, incrementing cycleNumber when wrapping from 11 to 0. */
export function advanceStep(pos: CyclePosition): CyclePosition {
  if (pos.step >= 11) {
    return { cycleNumber: pos.cycleNumber + 1, step: 0 };
  }
  return { cycleNumber: pos.cycleNumber, step: pos.step + 1 };
}

/** Revert one step through the 12-step cycle without dropping below cycle 1 step 0. */
export function revertStep(pos: CyclePosition): CyclePosition {
  if (pos.step <= 0) {
    if (pos.cycleNumber <= 1) {
      return { cycleNumber: 1, step: 0 };
    }
    return { cycleNumber: pos.cycleNumber - 1, step: 11 };
  }
  return { cycleNumber: pos.cycleNumber, step: pos.step - 1 };
}

/** Braineaters lose stress by feasting, never by recovering. */
function feasts(ch: RecoveryCharacterSnapshot): boolean {
  return ch.callingKey === 'braineater';
}

function refreshCallingState(state: CallingState): CallingState {
  return state.calling === 'shaman'
    ? { ...state, spiritPowers: state.spiritPowers.map((p) => ({ ...p, usedThisCycle: false })) }
    : state;
}

function recoverCharacter(ch: RecoveryCharacterSnapshot): RecoveredCharacter {
  return {
    id: ch.id,
    callingState: refreshCallingState(ch.callingState),
    stress: feasts(ch) ? ch.stress : 0,
    feral: feasts(ch) && ch.feral,
    supply: ch.supply.map((slot) => ({ ...slot, used: false })),
  };
}

function findLowestEmptyCreatureLair(rooms: readonly RecoveryRoomSnapshot[]): string | null {
  const emptyLairs = rooms
    .filter((room) => room.isCreatureLair && !room.isBuilding && !room.hasCreature)
    .toSorted((a, b) => a.tier - b.tier);
  return emptyLairs[0]?.id ?? null;
}

/** Compute every automatic state reset applied when entering the Lurking: Recovery step. */
export function recovery(campaign: RecoveryCampaignSnapshot): RecoveryChanges {
  const { characters, rooms } = campaign;

  return {
    characters: characters.map(recoverCharacter),
    stressClearedCount: characters.filter((ch) => ch.stress > 0 && !feasts(ch)).length,
    conditionsClearedCount: characters.filter((ch) => ch.shockedAttribute !== null || ch.bloodied)
      .length,
    feasters: characters.filter(feasts).map(({ name, stress }) => ({ name, stress })),
    refreshedSupplySlots: characters.flatMap((ch) => ch.supply).filter((slot) => slot.used).length,
    refreshedRooms: rooms.filter((room) => room.expendedOncePerCycle).map((room) => room.name),
    filledCreatureLairId: findLowestEmptyCreatureLair(rooms),
  };
}

/** Interpret a loot roll's individual d6 values into hoard gold and valuable items. */
export function countLoot(result: RollResult): LootCountOutcome {
  return {
    hoardGoldGained: result.dice.filter((die) => die >= 4).length,
    valuableItemsGained: result.dice.filter((die) => die === 6).length,
    dice: [...result.dice],
  };
}

/** Determine whether a completed pillaging raid raises the dungeon tier (max 4). */
export function dungeonTierAfterPillage(
  currentTier: number,
  targetFactionTier: number,
  hadSetupRaid: boolean,
  raidSucceeded: boolean
): number {
  if (!hadSetupRaid || !raidSucceeded || targetFactionTier <= currentTier || currentTier >= 4) {
    return currentTier;
  }
  return Math.min(4, currentTier + 1);
}
