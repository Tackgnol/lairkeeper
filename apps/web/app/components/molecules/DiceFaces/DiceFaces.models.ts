import type { RollResult } from '@wo/contracts';
import type { DieSize } from '../../../lib/sizes';

export interface DieEntry {
  uid: string;
  value: number;
  isKept: boolean;
}

export interface DiceFacesProps {
  result: RollResult;
  dieSize?: DieSize;
  className?: string;
}
