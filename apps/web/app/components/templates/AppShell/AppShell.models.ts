import type { ReactNode } from 'react';
import type { CampaignLayoutContextData } from '../CampaignLayoutTemplate/CampaignLayoutTemplate.models';

export interface AppShellProps {
  layout: CampaignLayoutContextData;
  currentPath: string;
  railSubtitle?: string;
  /** Charcoal masthead content; without it the Grimoire trigger sits in a plain parchment toolbar. */
  header?: ReactNode;
  /** Sticky action bar pinned above the bottom tabs. */
  footer?: ReactNode;
  /** Caps the reading width of single-task pages; omit for full-bleed boards. */
  measure?: 'narrow' | 'wide';
  children: ReactNode;
}
