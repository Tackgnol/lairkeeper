import { clsx } from 'clsx';
import type { RuledListProps } from './RuledList.models';
import './RuledList.styles.css';

/** Play-sheet list container with heavy top ink rule. */
export function RuledList({ children, topRule = true, className }: RuledListProps) {
  return (
    <div className={clsx('wo-ruled-list', topRule && 'wo-ruled-list--top-rule', className)}>
      {children}
    </div>
  );
}
