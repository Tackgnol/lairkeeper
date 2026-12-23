import type { CallingState } from '#callings/callings.models';

export type CyclePhaseKey = 'lurking' | 'calamity' | 'raiding' | 'blowback';

export interface CycleStepDef {
  index: number;
  phase: CyclePhaseKey;
  phaseOrder: number;
  stepKey: string;
}

export interface CyclePosition {
  cycleNumber: number;
  step: number;
}

export interface RecoveryCharacterSnapshot {
  id: string;
  name: string;
  callingKey: string;
  callingState: CallingState;
  stress: number;
  feral: boolean;
  shockedAttribute: string | null;
  bloodied: boolean;
  supply: { label: string; used: boolean }[];
}

/** An active character after recovery; shock and bloodied always clear, so they are not listed. */
export type RecoveredCharacter = Pick<
  RecoveryCharacterSnapshot,
  'id' | 'callingState' | 'stress' | 'feral' | 'supply'
>;

export interface RecoveryRoomSnapshot {
  id: string;
  name: string;
  isCreatureLair: boolean;
  hasCreature: boolean;
  isBuilding: boolean;
  tier: number;
  expendedOncePerCycle: boolean;
}

export interface RecoveryCampaignSnapshot {
  characters: readonly RecoveryCharacterSnapshot[];
  rooms: readonly RecoveryRoomSnapshot[];
}

export interface RecoveryChanges {
  characters: RecoveredCharacter[];
  stressClearedCount: number;
  conditionsClearedCount: number;
  /** Characters who only lose stress by feasting. */
  feasters: { name: string; stress: number }[];
  refreshedSupplySlots: number;
  refreshedRooms: string[];
  filledCreatureLairId: string | null;
}

export interface LootCountOutcome {
  hoardGoldGained: number;
  valuableItemsGained: number;
  dice: number[];
}
