/** Build 1-based slot numbers for a pip track of length max. */
export function buildPipSlots(max: number): number[] {
  return Array.from({ length: max }, (_, index) => index + 1);
}

/** Toggle the active last pip off when re-clicked; otherwise select the clicked slot. */
export function nextPipValue(current: number, slot: number): number {
  return slot === current ? slot - 1 : slot;
}
