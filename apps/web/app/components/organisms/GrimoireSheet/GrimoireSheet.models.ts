import type { ReactNode } from 'react';

export interface GrimoireSheetProps {
  id?: string;
  isOpen: boolean;
  onOpenChange: (next: boolean) => void;
  entryKey?: string | null;
  search?: ReactNode;
  children: ReactNode;
  inlinePreview?: boolean;
}
