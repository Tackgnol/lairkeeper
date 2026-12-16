import type { Role } from '@wo/contracts';
import type { ReactNode } from 'react';

export interface CampaignLayoutContextData {
  campaignId: string;
  campaignName: string;
  themeKey: string;
  dungeonTier: number;
  cycleNumber: number;
  currentCycleStep: number;
  playersVoteOnRaids: boolean;
  role: Role;
  memberId: string | null;
  displayName: string;
  firstCharacterId: string | null;
  ownCharacterId: string | null;
  hasActiveInvasion: boolean;
  pendingDutyRequestId: string | null;
  grimoirePinned?: boolean;
}

export interface CampaignLayoutTemplateProps {
  data: CampaignLayoutContextData;
  children: ReactNode;
}
