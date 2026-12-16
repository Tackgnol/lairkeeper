import type { RollMode, RollResult } from '@wo/contracts';
import type { ReactNode } from 'react';

export interface RollPanelProps {
  title: string;
  pool: number;
  poolInfoMark?: ReactNode;
  formulaNote?: string;
  formulaInfoMark?: ReactNode;
  canSpendHeart?: boolean;
  spendHeart?: boolean;
  onSpendHeartChange?: (next: boolean) => void;
  result?: RollResult | null;
  isSubmitting?: boolean;
  onRoll: (mode: RollMode) => void;
  tableConfirmLabel?: string;
  className?: string;
}
