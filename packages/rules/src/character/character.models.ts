import type { z } from 'zod';
import type {
  abilityGrantsSchema,
  attributeKeySchema,
  sheetModeSchema,
} from '#character/character.schemas';

export type AttributeKey = z.infer<typeof attributeKeySchema>;
export type SheetMode = z.infer<typeof sheetModeSchema>;
export type AbilityGrants = z.infer<typeof abilityGrantsSchema>;
export type XpTrack = 'wicked' | 'reckless' | 'guardian';
export type XpReward = 'new_ability' | 'action_dot' | 'guardian_advance';

export interface SpecialClockGrant {
  name: string;
  segments: number;
}

export interface AbilityGrantData {
  key: string;
  grants?: AbilityGrants;
}

export interface DerivedCharacterLimits {
  goldCap: number;
  maxHearts: number;
  defenses: number;
  gearSlots: number;
  supplySlots: number;
  restrictedSupplySlots: number;
  extraDowntimeActions: string[];
  replacesMinions: string | null;
  specialClocks: SpecialClockGrant[];
}

export interface StressChangeResult {
  stress: number;
  feral: boolean;
}

export interface GoldGainResult {
  gold: number;
  hoardOverflow: number;
}

export interface HarmState {
  shocked: Record<AttributeKey, boolean>;
  bloodied: boolean;
  dead: boolean;
}

export interface XpMarkResult {
  value: number;
  triggered: boolean;
  reward: XpReward | null;
}
