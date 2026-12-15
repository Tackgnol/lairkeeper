import type { AttributeKey } from '../../../lib/attributes';

export interface CharPhoneStatusProps {
  stress: number;
  hearts: number;
  maxHearts: number;
  shockedAttribute: AttributeKey | null;
  onAdjustStress: (delta: -1 | 1) => void;
  onToggleHeart: (nextHearts: number) => void;
}
