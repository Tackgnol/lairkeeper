import type { DieSize } from '../../../lib/sizes';

export interface DieProps {
  value: number;
  size?: DieSize;
  kept?: boolean;
  faded?: boolean;
  className?: string;
}
