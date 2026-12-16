import type { ReactNode } from 'react';
import type { AttributeKey } from '../../../lib/attributes';

export interface CharPhoneStatusProps {
  stress: number;
  hearts: number;
  maxHearts: number;
  shockedAttribute: AttributeKey | null;
  bloodied?: boolean;
  shockInfoMark?: ReactNode;
  bloodiedInfoMark?: ReactNode;
  onAdjustStress: (delta: -1 | 1) => void;
  onToggleHeart: (nextHearts: number) => void;
}
