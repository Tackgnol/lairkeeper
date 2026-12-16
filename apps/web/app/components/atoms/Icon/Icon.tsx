import {
  ArrowPathIcon,
  ArrowsPointingOutIcon,
  BookOpenIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClipboardDocumentIcon,
  EyeSlashIcon,
  LanguageIcon,
  MinusIcon,
  PlusIcon,
  TvIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { clsx } from 'clsx';
import { ICON_SIZE } from '../../../lib/sizes';
import type { IconProps } from './Icon.models';
import './Icon.styles.css';

const ICON_MAP = {
  'chevron-down': ChevronDownIcon,
  'chevron-right': ChevronRightIcon,
  plus: PlusIcon,
  minus: MinusIcon,
  tv: TvIcon,
  'eye-slash': EyeSlashIcon,
  clipboard: ClipboardDocumentIcon,
  'arrow-path': ArrowPathIcon,
  'fit-view': ArrowsPointingOutIcon,
  'x-mark': XMarkIcon,
  language: LanguageIcon,
  check: CheckIcon,
  'book-open': BookOpenIcon,
} as const;

/** Single HeroIcons wrapper atom for all interface glyphs (STD-003). */
export function Icon({ name, size = 'lg', className, ariaHidden = true }: IconProps) {
  const Svg = ICON_MAP[name];
  const px = ICON_SIZE[size];
  return (
    <Svg
      width={px}
      height={px}
      className={clsx('wo-icon', className)}
      aria-hidden={ariaHidden}
    />
  );
}
