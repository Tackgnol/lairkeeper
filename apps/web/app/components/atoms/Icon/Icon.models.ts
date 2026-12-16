import type { IconSize } from '../../../lib/sizes';

export type IconName =
  | 'chevron-down'
  | 'chevron-right'
  | 'plus'
  | 'minus'
  | 'tv'
  | 'eye-slash'
  | 'clipboard'
  | 'arrow-path'
  | 'fit-view'
  | 'x-mark'
  | 'language'
  | 'check'
  | 'book-open';

export interface IconProps {
  name: IconName;
  size?: IconSize;
  className?: string;
  ariaHidden?: boolean;
}
