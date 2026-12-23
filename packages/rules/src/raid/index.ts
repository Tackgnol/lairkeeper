import {
  CALAMITY_QUESTION_KEYS,
  FALLOUT_KIND,
  falloutTierSchema,
  type FalloutKind,
  type FalloutTier,
  type RollResult,
} from '@wo/contracts';
import { ticksFor } from '#dice';
import type { LootDiceBreakdown, LootDiceInput } from '#raid/raid.models';

export * from '#raid/raid.models';

/** Compute loot dice for a raid against a target faction. */
export function computeLootDice(input: LootDiceInput): LootDiceBreakdown {
  const tiersAbove = input.targetFactionTier === null ? -1 : input.targetFactionTier - input.dungeonTier;
  const atOrAboveTierBonus = tiersAbove >= 0 ? 1 : 0;
  const aboveTierBonus = Math.max(0, tiersAbove);
  const goodLootBonus = Math.max(0, input.goodLootSources);
  const adventurersBonus = Math.max(0, input.adventurersTakenOut);

  return {
    total: atOrAboveTierBonus + aboveTierBonus + goodLootBonus + adventurersBonus,
    atOrAboveTierBonus,
    aboveTierBonus,
    goodLootBonus,
    adventurersBonus,
  };
}

/** Pillaging is allowed only after a setup raid and against a faction above the dungeon tier. */
export function canPillage(
  dungeonTier: number,
  targetFactionTier: number,
  hasCompletedSetupRaid: boolean
): boolean {
  return hasCompletedSetupRaid && targetFactionTier > dungeonTier;
}

/** Map the count of "no" answers on the five dungeon logic questions to calamity dice. */
export function calamityDiceForReview(noAnswerCount: number): FalloutTier {
  // RULES-GAP R1: 0 "no" answers = 3d, 1-2 = 2d, 3 or more = 1d.
  if (noAnswerCount >= 3) {
    return 1;
  }
  if (noAnswerCount >= 1) {
    return 2;
  }
  return 3;
}

/** Count the dungeon logic questions a calamity review answers "no". */
export function countCalamityNos(review: Record<string, unknown>): number {
  return CALAMITY_QUESTION_KEYS.filter((key) => review[key] === true).length;
}

/** Dice for a fallout roll: calamity counts "no" answers, blowback takes the plan review tier (2d until reviewed). */
export function falloutPool(kind: FalloutKind, review: Record<string, unknown>): FalloutTier {
  if (kind === FALLOUT_KIND.Calamity) {
    return calamityDiceForReview(countCalamityNos(review));
  }
  return falloutTierSchema.safeParse(review.reviewTier).data ?? 2;
}

/** Return the dice pool for a faction roll (equal to tier, floored at 0). */
export function factionRollPool(factionTier: number): number {
  return Math.max(0, Math.floor(factionTier));
}

/** Compute clock ticks gained from a faction roll result. */
export function factionRollTicks(result: RollResult): number {
  return ticksFor(result, 'default');
}
