import type { ReactNode } from 'react';

export interface GrimoireBodyProps {
  /** From resolveGrimoireBodyState; `search` renders nothing because the results list replaces the body. */
  state: 'search' | 'error' | 'loading' | 'entry';
  onRetry: () => void;
  /** The entry view, shown only in the `entry` state. */
  children: ReactNode;
}
