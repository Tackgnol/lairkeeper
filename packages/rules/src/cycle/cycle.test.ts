import { describe, expect, it } from 'vitest';
import { defaultCallingState } from '#callings';
import {
  CYCLE_STEP_KEYS,
  CYCLE_STEPS,
  advanceStep,
  countLoot,
  cycleStepKeyAt,
  dungeonTierAfterPillage,
  recovery,
  revertStep,
} from '#cycle';

const usedSupply = (count: number) => Array.from({ length: count }, () => ({ label: 'Rope', used: true }));

describe('WO-022 cycle of play rules', () => {
  it('defines 12 steps deriving CYCLE_STEP_KEYS and advances/reverts cleanly across cycle boundaries', () => {
    expect(CYCLE_STEPS).toHaveLength(12);
    expect(CYCLE_STEP_KEYS).toHaveLength(12);
    expect(cycleStepKeyAt(7)).toBe('raiding.choose_plan');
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
          callingKey: 'brute',
          callingState: defaultCallingState('brute'),
          feral: false,
          supply: usedSupply(2),
        },
        {
          id: 'skarra',
          name: 'Skarra',
          stress: 2,
          shockedAttribute: null,
          bloodied: true,
          callingKey: 'brute',
          callingState: defaultCallingState('brute'),
          feral: false,
          supply: usedSupply(2),
        },
        {
          id: 'mallus',
          name: 'Mallus',
          stress: 1,
          shockedAttribute: null,
          bloodied: false,
          callingKey: 'brute',
          callingState: defaultCallingState('brute'),
          feral: false,
          supply: usedSupply(1),
        },
        {
          id: 'vex',
          name: 'Vex',
          stress: 3,
          shockedAttribute: null,
          bloodied: false,
          callingKey: 'braineater',
          callingState: defaultCallingState('braineater'),
          feral: false,
          supply: usedSupply(2),
        },
      ],
      rooms: [
        { id: 'altar', name: 'The Altar', isCreatureLair: false, hasCreature: false, isBuilding: false, tier: 2, expendedOncePerCycle: true },
        { id: 'lair-high', name: 'Deep Lair', isCreatureLair: true, hasCreature: false, isBuilding: false, tier: 3, expendedOncePerCycle: false },
        { id: 'lair-low', name: 'Creature Lair', isCreatureLair: true, hasCreature: false, isBuilding: false, tier: 2, expendedOncePerCycle: false },
        { id: 'lair-deeper', name: 'Abyss Lair', isCreatureLair: true, hasCreature: false, isBuilding: false, tier: 4, expendedOncePerCycle: false },
        { id: 'lair-unfinished', name: 'Half-dug Lair', isCreatureLair: true, hasCreature: false, isBuilding: true, tier: 1, expendedOncePerCycle: false },
        { id: 'lair-full', name: 'Filled Lair', isCreatureLair: true, hasCreature: true, isBuilding: false, tier: 1, expendedOncePerCycle: false },
      ],
    });

    expect(changes.characters.map((ch) => [ch.id, ch.stress])).toEqual([
      ['grizzik', 0],
      ['skarra', 0],
      ['mallus', 0],
      ['vex', 3],
    ]);
    expect(changes.characters.flatMap((ch) => ch.supply).some((slot) => slot.used)).toBe(false);
    expect(changes).toMatchObject({
      stressClearedCount: 3,
      conditionsClearedCount: 2,
      feasters: [{ name: 'Vex', stress: 3 }],
      refreshedSupplySlots: 7,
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
