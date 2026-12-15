import type { ReactNode } from 'react';

export interface BottomDrawerProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  ariaLabel: string;
  children: ReactNode;
  className?: string;
}
