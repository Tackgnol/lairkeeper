export interface CharacterAbilityItem {
  id: string;
  name: string;
  effect: string;
  core: boolean;
}

export interface CharacterGearItem {
  name: string;
  tokenFile?: string;
}

export interface CharacterSupplySlot {
  label: string;
  used: boolean;
}

export interface SupplySlotEntry {
  uid: string;
  slotPos: number;
  slot: CharacterSupplySlot;
}

export interface CharacterGearAndAbilitiesProps {
  abilities: readonly CharacterAbilityItem[];
  gear: readonly CharacterGearItem[];
  supply: readonly CharacterSupplySlot[];
  canEdit: boolean;
  onUseSupply: (slotPos: number) => void;
}
