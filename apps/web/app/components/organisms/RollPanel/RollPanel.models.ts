import type { RollMode, RollResult } from '@wo/contracts';

export interface RollPanelProps {
  title: string;
  pool: number;
  formulaNote?: string;
  canSpendHeart?: boolean;
  spendHeart?: boolean;
  onSpendHeartChange?: (next: boolean) => void;
  result?: RollResult | null;
  isSubmitting?: boolean;
  onRoll: (mode: RollMode) => void;
  tableConfirmLabel?: string;
  className?: string;
}
