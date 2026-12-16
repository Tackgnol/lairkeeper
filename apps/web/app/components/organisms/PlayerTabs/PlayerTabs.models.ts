import type { PlayerNavItem } from '../../../lib/player-nav';

export interface PlayerTabsProps {
  items: readonly PlayerNavItem[];
  currentPath: string;
}
