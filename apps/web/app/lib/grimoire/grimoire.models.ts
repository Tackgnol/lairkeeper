import type { Role } from '@wo/contracts';
import type { CycleStepKey } from '@wo/rules';
import type { GrimoireIndex, GrimoireValues, LoadedGrimoireEntry, ScreenId } from '@wo/grimoire';
import type { ReactNode, RefObject } from 'react';

export interface GrimoireMomentInput {
  screen: ScreenId;
  step?: CycleStepKey;
  state?: Readonly<Record<string, string>>;
  values?: GrimoireValues;
}

export type GrimoireOpenVia = 'trigger' | 'key' | 'info' | 'pinned' | 'link';

export interface GrimoireContextValue {
  open: boolean;
  sheetOpen: boolean;
  /** Whether the surface for this viewport is showing: the sheet on narrow screens, the panel otherwise. */
  visible: boolean;
  pinned: boolean;
  pinnedKey: string | null;
  canGoBack: boolean;
  loading: boolean;
  loadError: boolean;
  retryLoad: () => void;
  index: GrimoireIndex | null;
  entry: LoadedGrimoireEntry | null;
  momentValues: GrimoireValues;
  role: Role;
  query: string;
  results: LoadedGrimoireEntry[];
  panelId: string;
  titleRef: RefObject<HTMLHeadingElement | null>;
  toggle: (via?: GrimoireOpenVia) => void;
  close: () => void;
  show: (key: string, via?: GrimoireOpenVia) => void;
  back: () => void;
  clearPinnedEntry: () => void;
  setPinned: (next: boolean) => void;
  setQuery: (next: string) => void;
  setMoment: (moment: GrimoireMomentInput | null) => void;
  registerOpener: (el: HTMLElement | null) => void;
}

export interface GrimoireProviderProps {
  initialPinned?: boolean;
  initialIndex?: GrimoireIndex | null;
  loader?: (locale: 'en' | 'pl') => Promise<GrimoireIndex>;
  roleOverride?: Role;
  children: ReactNode;
}
