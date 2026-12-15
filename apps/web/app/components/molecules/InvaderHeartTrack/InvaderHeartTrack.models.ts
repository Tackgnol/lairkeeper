import type { HeartSize } from '../../../lib/sizes';

export interface InvaderHeartTrackProps {
  label: string;
  maxHearts: number;
  slashes: number;
  heartSize?: HeartSize;
  className?: string;
}
