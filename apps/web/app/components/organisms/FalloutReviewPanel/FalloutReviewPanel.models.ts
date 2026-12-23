import type { FalloutKind, FalloutTier } from '@wo/contracts';

export interface FalloutReviewPanelProps {
  kind: FalloutKind;
  canEdit: boolean;
  answers: Record<string, unknown>;
  blowbackPool: number;
  onSelectBlowbackTier: (tier: FalloutTier) => void;
}
