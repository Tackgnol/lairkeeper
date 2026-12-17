import type { NavItem } from '../../../lib/campaign-nav';

export interface RailProps {
  campaignName: string;
  subtitle?: string;
  currentPath: string;
  items: readonly NavItem[];
  footerItems: readonly NavItem[];
  className?: string;
}
