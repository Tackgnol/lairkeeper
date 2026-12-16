import type { ReactNode } from 'react';

export interface GrimoirePanelProps {
  id?: string;
  pinned: boolean;
  onPinnedChange: (next: boolean) => void;
  onClose: () => void;
  entryKey?: string | null;
  search?: ReactNode;
  children: ReactNode;
  inlinePreview?: boolean;
}
