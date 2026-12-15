import type { Role } from '@wo/contracts';
import { createContext, useContext } from 'react';

export interface ViewModeContextValue {
  role: Role;
  effectiveMode: Role;
  isTablePreview: boolean;
  toggleTablePreview: () => void;
}

export const ViewModeContext = createContext<ViewModeContextValue>({
  role: 'gm',
  effectiveMode: 'gm',
  isTablePreview: false,
  toggleTablePreview: () => {},
});

/** Read the active viewer mode (gm, player, or table) for GmOnly and shell layout decisions. */
export function useViewMode(): ViewModeContextValue {
  return useContext(ViewModeContext);
}
