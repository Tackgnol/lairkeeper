const MIN_GOLD_SLOTS = 3;

/** Build the ordered slot indices rendered as gold coins in the phone header. */
export function buildGoldSlots(goldCap: number): number[] {
  return Array.from({ length: Math.max(goldCap, MIN_GOLD_SLOTS) }, (_, idx) => idx);
}
