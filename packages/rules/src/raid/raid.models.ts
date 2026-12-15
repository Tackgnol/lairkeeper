export interface LootDiceInput {
  dungeonTier: number;
  targetFactionTier: number;
  goodLootSources: number;
  adventurersTakenOut: number;
}

export interface LootDiceBreakdown {
  total: number;
  atOrAboveTierBonus: number;
  aboveTierBonus: number;
  goodLootBonus: number;
  adventurersBonus: number;
}
