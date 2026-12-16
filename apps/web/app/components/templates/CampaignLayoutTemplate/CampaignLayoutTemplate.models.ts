import type { CampaignLayoutContextData } from '../../../lib/campaign-layout';
import type { ReactNode } from 'react';

export interface CampaignLayoutTemplateProps {
  data: CampaignLayoutContextData;
  children: ReactNode;
}
