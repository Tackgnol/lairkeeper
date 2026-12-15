import type { TokenSize } from '../../../lib/sizes';

export interface TokenProps {
  file: string;
  alt: string;
  size?: TokenSize;
  className?: string;
}
