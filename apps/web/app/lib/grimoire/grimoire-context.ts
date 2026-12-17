import { ROLE } from '@wo/contracts';
import { createContext, useContext, useEffect } from 'react';
import type { GrimoireContextValue, GrimoireMomentInput } from './grimoire.models';

const NOOP = () => {};

const FALLBACK_TITLE_REF = { current: null };

const DEFAULT_GRIMOIRE_CONTEXT: GrimoireContextValue = {
  open: false,
  sheetOpen: false,
  visible: false,
  pinned: false,
  pinnedKey: null,
  canGoBack: false,
  loading: false,
  loadError: false,
  retryLoad: NOOP,
  index: null,
  entry: null,
  momentValues: {},
  role: ROLE.Player,
  query: '',
  results: [],
  panelId: 'wo-grimoire-panel',
  titleRef: FALLBACK_TITLE_REF,
  toggle: NOOP,
  close: NOOP,
  show: NOOP,
  back: NOOP,
  clearPinnedEntry: NOOP,
  setPinned: NOOP,
  setQuery: NOOP,
  setMoment: NOOP,
  registerOpener: NOOP,
};

export const GrimoireContext = createContext<GrimoireContextValue>(DEFAULT_GRIMOIRE_CONTEXT);

/** Access Grimoire open state, navigation actions, search state, and current entry. */
export function useGrimoire(): GrimoireContextValue {
  return useContext(GrimoireContext);
}

/** Report the active screen's Grimoire moment; compared field-by-field inside the reducer so re-renders never reset state. */
export function useGrimoireMoment(moment: GrimoireMomentInput): void {
  const { setMoment } = useGrimoire();

  useEffect(() => {
    setMoment(moment);
  }, [setMoment, moment]);

  useEffect(() => {
    return () => {
      setMoment(null);
    };
  }, [setMoment]);
}
