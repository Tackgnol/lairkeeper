import type { Ref } from 'react';
import type { TextAreaProps } from 'react-aria-components';

export interface WriteInAreaProps extends Omit<TextAreaProps, 'className'> {
  textareaRef?: Ref<HTMLTextAreaElement>;
  className?: string;
}
