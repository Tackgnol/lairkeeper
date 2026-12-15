import type { z } from 'zod';
import type { createCampaignSchema } from './CampaignsPage.schemas';

export type CreateCampaignValues = z.infer<typeof createCampaignSchema>;

export interface UserCampaignSummary {
  campaignId: string;
  name: string;
  themeKey: string;
  dungeonTier: number;
  cycleNumber: number;
  joinCode: string;
  role: 'gm' | 'player';
  characterName: string | null;
}

export interface CampaignsPageProps {
  campaigns: readonly UserCampaignSummary[];
  signedIn: boolean;
  actionError?: string | null;
}
