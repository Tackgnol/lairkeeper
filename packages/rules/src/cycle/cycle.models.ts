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
  stress: number;
  shockedAttribute: string | null;
  bloodied: boolean;
  usedSupplyCount: number;
  /** Braineaters lose stress by feasting, never by recovering. */
  keepsStress: boolean;
}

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
  clearedCharacterIds: string[];
  refreshedSupplySlots: number;
  refreshedRooms: string[];
  filledCreatureLairId: string | null;
}

export interface LootCountOutcome {
  hoardGoldGained: number;
  valuableItemsGained: number;
  dice: number[];
}
