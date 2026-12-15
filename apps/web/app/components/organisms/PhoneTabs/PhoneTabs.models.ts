export interface PhoneTabsProps {
  campaignId: string;
  currentPath: string;
  currentCycleStep: number;
  playersVoteOnRaids: boolean;
  hasActiveInvasion: boolean;
  pendingDutyRequestId?: string | null;
}
