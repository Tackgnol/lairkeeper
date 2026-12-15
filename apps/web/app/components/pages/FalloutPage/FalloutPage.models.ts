import type { RollResult } from '@wo/contracts';
import type { FalloutKind, FalloutSeverity, FalloutTier } from '../../../lib/fallout';
import type { StageFigure } from '../../organisms/Stage/Stage.models';
import type { CampaignLayoutContextData } from '../../templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';

export interface FalloutPresentation {
  figures: StageFigure[];
  tier: FalloutTier;
}

export interface FalloutRecordView {
  id: string;
  kind: FalloutKind;
  pool: number;
  reviewState: Record<string, unknown>;
  lastRoll: RollResult | null;
  severity: FalloutSeverity | null;
  note: string;
  randomEntry: number | null;
}

export interface FalloutPocketedCounts {
  minorCalamity: number;
  majorCalamity: number;
  minorBlowback: number;
  majorBlowback: number;
}

export interface ResolvedFalloutView {
  activeRecord: FalloutRecordView | null;
  answers: Record<string, boolean>;
  noCount: number;
  pool: number;
  presentation: FalloutPresentation;
  minorPocketed: number;
  majorPocketed: number;
}

export interface FalloutPageProps {
  layout: CampaignLayoutContextData;
  calamity: FalloutRecordView | null;
  blowback: FalloutRecordView | null;
  pocketedCounts: FalloutPocketedCounts;
}
