import type { ReactNode } from 'react';

export interface LootDiceCardProps {
  total: number;
  atOrAboveTierBonus: number;
  aboveTierBonus: number;
  adventurersBonus: number;
  goodLootSources: number;
  dungeonTier: number;
  targetTier: number;
  pillageReady: boolean;
  canEdit: boolean;
  onGoodLootChange: (nextCount: number) => void;
  infoMark?: ReactNode;
}
