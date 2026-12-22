/** Sum all allocated action dots across the character's rating map. */
export function countSpentDots(ratings: Record<string, number>): number {
  return Object.values(ratings).reduce((sum, n) => sum + n, 0);
}
