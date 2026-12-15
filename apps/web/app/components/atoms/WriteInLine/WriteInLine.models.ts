import type { Ref } from 'react';
import type { InputProps } from 'react-aria-components';

export type WriteInSizeVariant = 'body' | 'heading' | 'display';

export interface WriteInLineProps extends Omit<InputProps, 'className'> {
  inputRef?: Ref<HTMLInputElement>;
  sizeVariant?: WriteInSizeVariant;
  seedKey?: string;
  className?: string;
}
