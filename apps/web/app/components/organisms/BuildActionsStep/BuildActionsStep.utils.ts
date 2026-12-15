import { ATTRIBUTE_GROUPS } from '../../../lib/attributes';

export const MAX_STARTING_ACTION_RATING = 2;

export const ALL_ACTION_KEYS: readonly string[] = ATTRIBUTE_GROUPS.flatMap(
  (group) => group.actions
);

/** Sum all allocated action dots across the character's rating map. */
export function countSpentDots(ratings: Record<string, number>): number {
  return Object.values(ratings).reduce((sum, n) => sum + n, 0);
}
