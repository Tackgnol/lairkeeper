import type { PortraitSize } from '../../../lib/sizes';

export interface PortraitProps {
  file: string;
  alt: string;
  size?: PortraitSize;
  shadow?: boolean;
  className?: string;
}
