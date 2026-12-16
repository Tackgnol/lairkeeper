import type { DungeonFeatureKind } from '@wo/contracts';
import type { ReactNode } from 'react';

export interface InvasionDutyRow {
  id: string;
  roomId: string;
  kind: DungeonFeatureKind;
  tier: number;
  description: string;
  dutyMemberId: string | null;
  dutyOwnerName: string;
  dutyOwnerPortrait: string;
  timesUsedThisInvasion: number;
  tokenFile: string;
}

export interface InvasionDutiesTableProps {
  invasionId: string;
  roomName: string;
  features: readonly InvasionDutyRow[];
  showGmControls: boolean;
  onRequestDuty: (feature: InvasionDutyRow, pool: number) => void;
  onGmRollDuty: (feature: InvasionDutyRow, pool: number) => void;
  dutyPoolInfoMark?: ReactNode;
}
