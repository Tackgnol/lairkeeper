import type { FactionAlignment } from '@wo/contracts';

export interface BannerPlateProps {
  alignment: FactionAlignment;
  tier: number;
  name: string;
  className?: string;
}
