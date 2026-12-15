import type { ReactNode } from 'react';

export interface DesktopShellProps {
  campaignId: string;
  campaignName: string;
  railSubtitle?: string;
  currentPath: string;
  firstCharacterId?: string | null;
  children: ReactNode;
}
