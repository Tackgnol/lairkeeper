import type { InkRole } from '../../../lib/ink/ink.models';
import type { PipSize } from '../../../lib/sizes';

export type PipAccent = Exclude<InkRole, 'none' | 'paper'>;

export interface InkPipProps {
  filled: boolean;
  accent?: PipAccent;
  size?: PipSize;
  onPress?: () => void;
  ariaLabel?: string;
  seedKey?: string;
  className?: string;
}
