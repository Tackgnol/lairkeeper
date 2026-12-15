import { ROLE } from '@wo/contracts';
import { useViewMode } from '../../../lib/view-mode';
import type { GmOnlyProps } from './GmOnly.models';

/** Renders children exclusively when effectiveMode is ROLE.Gm (absent from HTML in table/player views). */
export function GmOnly({ children }: GmOnlyProps) {
  const { effectiveMode } = useViewMode();
  if (effectiveMode !== ROLE.Gm) {
    return null;
  }
  return <>{children}</>;
}
