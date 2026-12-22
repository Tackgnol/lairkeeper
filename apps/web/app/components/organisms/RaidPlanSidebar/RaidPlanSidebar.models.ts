import type { LootDiceBreakdown } from '@wo/rules';
import type { ReactNode } from 'react';
import type { RaidPlanOption } from '~/lib/raid-board';

export type { RaidPlanOption };

export interface RaidPlanSidebarProps {
  plans: readonly RaidPlanOption[];
  selectedPlanKey: string;
  dungeonTier: number;
  targetTier: number;
  loot: LootDiceBreakdown;
  goodLootSources: number;
  setupReady: boolean;
  showVotes: boolean;
  isGm: boolean;
  onSelectPlan: (planKey: string) => void;
  onGoodLootChange: (nextCount: number) => void;
  resolveForm?: ReactNode;
  lootInfoMark?: ReactNode;
  selectedPlanInfoMark?: ReactNode;
}
