import type { PipSize } from '../../../lib/sizes';
import type { PipAccent } from '../../atoms/InkPip/InkPip.models';

export interface PipTrackProps {
  label: string;
  max: number;
  value: number;
  accent?: PipAccent;
  size?: PipSize;
  interactive?: boolean;
  onSelect?: (nextValue: number) => void;
  className?: string;
}
