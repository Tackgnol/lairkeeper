import type { CharacterSupplySlot, SupplySlotEntry } from './CharacterGearAndAbilities.models';

/** Index character supply slots with stable keys for rendering. */
export function buildSupplyEntries(supply: readonly CharacterSupplySlot[]): SupplySlotEntry[] {
  return supply.map((slot, slotPos) => ({
    uid: `supply-${slotPos}-${slot.label || 'open'}`,
    slotPos,
    slot,
  }));
}
