import type { FalloutKind, FalloutSeverity, FalloutTier, RollResult } from '@wo/contracts';
import type { StageFigure } from '@organisms/Stage/Stage.models';
import type { CampaignLayoutContextData } from '~/lib/campaign-layout';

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
  pocketed: boolean;
}

export interface FalloutPocketedCounts {
  minorCalamity: number;
  majorCalamity: number;
  minorBlowback: number;
  majorBlowback: number;
}

export interface ResolvedFalloutView {
  activeRecord: FalloutRecordView | null;
  answers: Record<string, unknown>;
  noCount: number;
  pool: FalloutTier;
  /** The last roll, unless the review has since changed how many dice to roll. */
  lastRoll: RollResult | null;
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
