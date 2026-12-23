import { describe, expect, it } from 'vitest';
import {
  calamityDiceForReview,
  canPillage,
  computeLootDice,
  factionRollPool,
  factionRollTicks,
  falloutPool,
} from '#raid';

describe('WO-024 raids, fallout, and factions rules', () => {
  it('awards no tier dice without a target, even at dungeon tier 0', () => {
    expect(
      computeLootDice({
        dungeonTier: 0,
        targetFactionTier: null,
        goodLootSources: 1,
        adventurersTakenOut: 0,
      }).total
    ).toBe(1);
  });

  it('matches the Plan a raid artboard loot calculation for all six Quiet Valley factions', () => {
    // Dungeon tier 2, 1 good loot source, 0 adventurers taken out
    const demoFactions = [
      { key: 'iron', tier: 3, expectedTotal: 3 },
      { key: 'tower', tier: 3, expectedTotal: 3 },
      { key: 'grave', tier: 2, expectedTotal: 2 },
      { key: 'ashford', tier: 2, expectedTotal: 2 },
      { key: 'thorn', tier: 2, expectedTotal: 2 },
      { key: 'mill', tier: 1, expectedTotal: 1 },
    ];
    for (const faction of demoFactions) {
      const breakdown = computeLootDice({
        dungeonTier: 2,
        targetFactionTier: faction.tier,
        goodLootSources: 1,
        adventurersTakenOut: 0,
      });
      expect(breakdown.total).toBe(faction.expectedTotal);
    }

    expect(
      computeLootDice({
        dungeonTier: 2,
        targetFactionTier: 4,
        goodLootSources: 2,
        adventurersTakenOut: 1,
      })
    ).toEqual({
      total: 6,
      atOrAboveTierBonus: 1,
      aboveTierBonus: 2,
      goodLootBonus: 2,
      adventurersBonus: 1,
    });
  });

  it('checks pillaging eligibility, blowback dice, calamity dice, and faction rolls', () => {
    expect(canPillage(2, 3, true)).toBe(true);
    expect(canPillage(2, 3, false)).toBe(false);
    expect(canPillage(2, 2, true)).toBe(false);

    expect(falloutPool('blowback', {})).toBe(2);
    expect(falloutPool('blowback', { reviewTier: 1 })).toBe(1);
    expect(falloutPool('blowback', { reviewTier: 3 })).toBe(3);
    expect(falloutPool('calamity', {})).toBe(3);
    expect(falloutPool('calamity', { growth: true, hierarchy: false })).toBe(2);
    expect(falloutPool('calamity', { obsolete: true })).toBe(3);

    expect(calamityDiceForReview(0)).toBe(3);
    expect(calamityDiceForReview(1)).toBe(2);
    expect(calamityDiceForReview(2)).toBe(2);
    expect(calamityDiceForReview(3)).toBe(1);
    expect(calamityDiceForReview(5)).toBe(1);

    expect(factionRollPool(3)).toBe(3);
    expect(factionRollPool(0)).toBe(0);
    expect(factionRollTicks({ dice: [6, 4], kept: 6, keptIndex: 0, twoSixes: false })).toBe(2);
  });
});
