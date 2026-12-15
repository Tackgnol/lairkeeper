import type { RaidFactionItem, RaidPlanOption } from '../../../lib/raid-board';
import type { CampaignLayoutContextData } from '../../templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';

export type { RaidFactionItem };
export type RaidPlanRef = RaidPlanOption;

export interface RaidPageProps {
  layout: CampaignLayoutContextData;
  raid: {
    id: string;
    targetFactionId: string | null;
    goal: string;
    planKey: string;
    goodLootSources: number;
    status: 'planning' | 'active' | 'resolved';
    setupCompleted: boolean;
  } | null;
  factions: readonly RaidFactionItem[];
  plans: readonly RaidPlanRef[];
  goals: readonly string[];
  voteSummary: { locked: number; total: number };
}
