import type { RaidFactionItem, RaidPlanOption } from '../../../lib/raid-board';
import type { CampaignLayoutContextData } from '../../templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';

export interface RaidPhonePageProps {
  layout: CampaignLayoutContextData;
  raidId: string | null;
  factions: readonly RaidFactionItem[];
  plans: readonly RaidPlanOption[];
  myVote: { targetFactionId: string | null; planKey: string | null; locked: boolean };
  voteCounts: { locked: number; total: number };
  myPortraitFile: string;
}
