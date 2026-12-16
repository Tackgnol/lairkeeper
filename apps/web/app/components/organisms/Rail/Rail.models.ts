import type { PlayerNavItem } from '../../../lib/player-nav';

export interface RailProps {
  campaignId: string;
  campaignName: string;
  subtitle?: string;
  currentPath: string;
  showGmLink?: boolean;
  firstCharacterId?: string | null;
  /** Replaces the GM chapter links, so players see the same items here as in their bottom tabs. */
  playerItems?: readonly PlayerNavItem[];
  className?: string;
}
