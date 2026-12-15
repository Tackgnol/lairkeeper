export interface LootDiceCardProps {
  total: number;
  atOrAboveTierBonus: number;
  aboveTierBonus: number;
  goodLootSources: number;
  dungeonTier: number;
  targetTier: number;
  pillageReady: boolean;
  canEdit: boolean;
  onGoodLootChange: (nextCount: number) => void;
}
