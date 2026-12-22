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
  pool: number;
  isAwaitingRoll: boolean;
  tokenFile: string;
}

export interface InvasionDutiesTableProps {
  invasionId: string;
  roomName: string;
  features: readonly InvasionDutyRow[];
  showGmControls: boolean;
  onRequestDuty: (featureId: string) => void;
  onGmRollDuty: (featureId: string) => void;
  dutyPoolInfoMark?: ReactNode;
}
