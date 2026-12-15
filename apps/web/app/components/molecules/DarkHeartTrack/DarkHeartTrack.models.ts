import type { HeartSize } from '../../../lib/sizes';

export interface DarkHeartTrackProps {
  label: string;
  maxHearts: number;
  filledHearts: number;
  heartSize?: HeartSize;
  interactive?: boolean;
  onToggleHeart?: (index: number) => void;
  className?: string;
}
