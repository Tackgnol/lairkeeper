import { CYCLE_STEP_KEYS } from '@wo/contracts';
import { describe, expect, it } from 'vitest';
import {
  CYCLE_STEPS,
  advanceStep,
  countLoot,
  dungeonTierAfterPillage,
  recovery,
  revertStep,
} from '#cycle';

describe('WO-022 cycle of play rules', () => {
  it('defines 12 steps matching CYCLE_STEP_KEYS and advances/reverts cleanly across cycle boundaries', () => {
    expect(CYCLE_STEPS).toHaveLength(12);
    expect(CYCLE_STEPS.map((s) => `${s.phase}.${s.stepKey}`)).toEqual([...CYCLE_STEP_KEYS]);
    expect(advanceStep({ cycleNumber: 1, step: 0 })).toEqual({ cycleNumber: 1, step: 1 });
    expect(advanceStep({ cycleNumber: 7, step: 11 })).toEqual({ cycleNumber: 8, step: 0 });
    expect(revertStep({ cycleNumber: 7, step: 2 })).toEqual({ cycleNumber: 7, step: 1 });
    expect(revertStep({ cycleNumber: 7, step: 0 })).toEqual({ cycleNumber: 6, step: 11 });
    expect(revertStep({ cycleNumber: 1, step: 0 })).toEqual({ cycleNumber: 1, step: 0 });
  });

  it('produces the exact recovery summary for the Gnawing Deep demo campaign', () => {
    const changes = recovery({
      characters: [
        {
          id: 'grizzik',
          name: 'Grizzik',
          stress: 4,
          shockedAttribute: 'brains',
          bloodied: false,
          usedSupplyCount: 2,
          usedDefensesCount: 2,
          expendedAbilities: [],
        },
        {
          id: 'skarra',
          name: 'Skarra',
          stress: 2,
          shockedAttribute: null,
          bloodied: true,
          usedSupplyCount: 2,
          usedDefensesCount: 2,
          expendedAbilities: [],
        },
        {
          id: 'mallus',
          name: 'Mallus',
          stress: 1,
          shockedAttribute: null,
          bloodied: false,
          usedSupplyCount: 1,
          usedDefensesCount: 1,
          expendedAbilities: ['Bonded Spirit'],
        },
        {
          id: 'vex',
          name: 'Vex',
          stress: 0,
          shockedAttribute: null,
          bloodied: false,
          usedSupplyCount: 2,
          usedDefensesCount: 1,
          expendedAbilities: [],
        },
      ],
      rooms: [
        { id: 'altar', name: 'The Altar', isCreatureLair: false, hasCreature: false, tier: 2, expendedOncePerCycle: true },
        { id: 'lair-high', name: 'Deep Lair', isCreatureLair: true, hasCreature: false, tier: 3, expendedOncePerCycle: false },
        { id: 'lair-low', name: 'Creature Lair', isCreatureLair: true, hasCreature: false, tier: 2, expendedOncePerCycle: false },
        { id: 'lair-deeper', name: 'Abyss Lair', isCreatureLair: true, hasCreature: false, tier: 4, expendedOncePerCycle: false },
        { id: 'lair-full', name: 'Filled Lair', isCreatureLair: true, hasCreature: true, tier: 1, expendedOncePerCycle: false },
      ],
    });

    expect(changes).toEqual({
      clearedCharacterIds: ['grizzik', 'skarra', 'mallus'],
      refreshedSupplySlots: 7,
      refreshedDefenses: 6,
      refreshedAbilities: ['Bonded Spirit'],
      refreshedRooms: ['The Altar'],
      filledCreatureLairId: 'lair-low',
    });

    expect(recovery({ characters: [], rooms: [] }).filledCreatureLairId).toBeNull();
  });

  it('counts loot dice and checks dungeon tier increase after pillaging', () => {
    expect(countLoot({ dice: [2, 5, 6], kept: 6, keptIndex: 2, twoSixes: false })).toEqual({
      hoardGoldGained: 2,
      valuableItemsGained: 1,
      dice: [2, 5, 6],
    });

    expect(dungeonTierAfterPillage(2, 3, true, true)).toBe(3);
    expect(dungeonTierAfterPillage(2, 2, true, true)).toBe(2);
    expect(dungeonTierAfterPillage(2, 3, false, true)).toBe(2);
    expect(dungeonTierAfterPillage(2, 3, true, false)).toBe(2);
    expect(dungeonTierAfterPillage(4, 4, true, true)).toBe(4);
  });
});
