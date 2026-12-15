import type { ClockSize } from '../../../lib/sizes';

export interface InkClockProps {
  name: string;
  size: number;
  filled: number;
  diameter?: ClockSize;
  interactive?: boolean;
  onTick?: () => void;
  seedKey?: string;
  className?: string;
}
