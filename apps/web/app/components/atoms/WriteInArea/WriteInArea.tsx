import { clsx } from 'clsx';
import { TextArea } from 'react-aria-components';
import type { WriteInAreaProps } from './WriteInArea.models';
import './WriteInArea.styles.css';

/** Ruled multi-line write-in textarea built on React Aria TextArea. */
export function WriteInArea({ textareaRef, className, ...rest }: WriteInAreaProps) {
  return <TextArea ref={textareaRef} className={clsx('wo-write-in-area', className)} {...rest} />;
}
