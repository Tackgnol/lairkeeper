import type { CampaignLayoutContextData } from '../../templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';

export interface DowntimePhonePageProps {
  layout: CampaignLayoutContextData;
  character: {
    id: string;
    name: string;
    downtimeActivity: string | null;
    downtimeDetail: string;
    extraSlots: string[];
  } | null;
  activities: readonly { key: string; name: string }[];
  clocks: readonly { id: string; name: string; filled: number; size: number }[];
}
