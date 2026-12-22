export interface LootDiceInput {
  dungeonTier: number;
  /** Null while no target is chosen, which earns no tier dice. */
  targetFactionTier: number | null;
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
