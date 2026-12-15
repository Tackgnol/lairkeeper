import type { DutyRequestStatus, RollResult } from '@wo/contracts';
import type { CampaignLayoutContextData } from '../../templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';

export interface DutyPhonePageProps {
  layout: CampaignLayoutContextData;
  request: {
    id: string;
    pool: number;
    status: DutyRequestStatus;
    result: RollResult | null;
    roomName: string;
    featureKind: string;
    featureTier: number;
    featureDescription: string;
    featureTokenFile: string;
    timesUsedBefore: number;
  };
  invaders: readonly { id: string; name: string; figureFile: string }[];
}
