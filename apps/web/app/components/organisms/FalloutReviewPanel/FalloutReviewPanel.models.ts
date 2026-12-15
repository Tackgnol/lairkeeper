import type { CalamityQuestionKey, FalloutKind, FalloutTier } from '../../../lib/fallout';

export interface FalloutReviewPanelProps {
  kind: FalloutKind;
  canEdit: boolean;
  answers: Record<string, boolean>;
  blowbackPool: number;
  onToggleCalamityAnswer: (questionKey: CalamityQuestionKey, checked: boolean) => void;
  onSelectBlowbackTier: (tier: FalloutTier) => void;
}
