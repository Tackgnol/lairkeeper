import type { RaidKind } from '@wo/contracts';
import type { RaidFactionItem, RaidPlanOption } from '~/lib/raid-board';
import type { CampaignLayoutContextData } from '~/lib/campaign-layout';

export type { RaidFactionItem };
export type RaidPlanRef = RaidPlanOption;

export interface RaidPageProps {
  layout: CampaignLayoutContextData;
  raid: {
    /** Null until the first planning edit opens a raid. */
    id: string | null;
    kind: RaidKind;
    targetFactionId: string | null;
    goal: string;
    planKey: string;
    goodLootSources: number;
    setupReady: boolean;
    hasSetOut: boolean;
  };
  factions: readonly RaidFactionItem[];
  plans: readonly RaidPlanRef[];
  goals: readonly string[];
  voteSummary: { locked: number; total: number };
}
