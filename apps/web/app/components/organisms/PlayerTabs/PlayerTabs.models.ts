import type { NavItem } from '../../../lib/campaign-nav';

export interface PlayerTabsProps {
  items: readonly NavItem[];
  currentPath: string;
  className?: string;
}
