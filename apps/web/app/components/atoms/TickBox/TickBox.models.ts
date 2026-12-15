import type { ReactNode } from 'react';

export interface TickBoxProps {
  label: ReactNode;
  isSelected: boolean;
  onChange?: (selected: boolean) => void;
  isDisabled?: boolean;
  strikeWhenSelected?: boolean;
  name?: string;
  value?: string;
  seedKey?: string;
  className?: string;
}
