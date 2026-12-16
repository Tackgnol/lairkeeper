import type { ReactNode } from 'react';

export type InkButtonVariant = 'primary' | 'secondary' | 'done' | 'dashed' | 'ghost' | 'link';
export type InkButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonFrameSize {
  width: number;
  height: number;
}

export interface InkButtonProps {
  children: ReactNode;
  variant?: InkButtonVariant;
  size?: InkButtonSize;
  type?: 'button' | 'submit' | 'reset';
  name?: string;
  value?: string;
  isDisabled?: boolean;
  seedKey?: string;
  className?: string;
  onPress?: () => void;
  ariaLabel?: string;
  ariaExpanded?: boolean;
  ariaControls?: string;
  ariaKeyshortcuts?: string;
  fullWidth?: boolean;
  square?: boolean;
  circle?: boolean;
}
