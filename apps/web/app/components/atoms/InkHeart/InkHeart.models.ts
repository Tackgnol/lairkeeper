import type { HeartSize } from '../../../lib/sizes';

export interface InkHeartProps {
  size?: HeartSize;
  filled?: boolean;
  slashes?: 0 | 1 | 2;
  className?: string;
}
