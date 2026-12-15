import { clsx } from 'clsx';
import type { RuledRowProps } from './RuledRow.models';
import './RuledRow.styles.css';

/** Ink-ruled row used across play-sheet lists instead of rounded cards. */
export function RuledRow({ children, highlighted = false, className }: RuledRowProps) {
  return (
    <div className={clsx('wo-ruled-row', highlighted && 'wo-ruled-row--highlighted', className)}>
      {children}
    </div>
  );
}
