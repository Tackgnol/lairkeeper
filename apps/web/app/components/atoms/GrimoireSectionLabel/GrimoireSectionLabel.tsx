import { clsx } from 'clsx';
import type { GrimoireSectionLabelProps } from './GrimoireSectionLabel.models';
import './GrimoireSectionLabel.styles.css';

/** Small-caps blood heading label atom used between sections of a Grimoire entry. */
export function GrimoireSectionLabel({ children, className }: GrimoireSectionLabelProps) {
  return <h3 className={clsx('wo-grim-section-label', className)}>{children}</h3>;
}
