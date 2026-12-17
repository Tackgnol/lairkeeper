import { type GrimoireLocale, search } from '@wo/grimoire';
import { useCallback, useEffect, useId, useReducer, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useIsNarrow } from '~/hooks/useIsNarrow';
import { trackEvent } from '~/lib/analytics';
import { useViewMode } from '~/lib/view-mode';
import {
  SEARCH_ANALYTICS_DEBOUNCE_MS,
  useGrimoireFocusAndAnalytics,
  useGrimoireShortcut,
  useLazyGrimoireIndex,
} from './GrimoireProvider.hooks';
import { GrimoireContext } from './grimoire-context';
import { writeGrimoirePinnedCookie } from './grimoire-cookie';
import type {
  GrimoireContextValue,
  GrimoireMomentInput,
  GrimoireOpenVia,
  GrimoireProviderProps,
} from './grimoire.models';
import { deriveGrimoireView, momentsEqual } from './grimoire.utils';

interface GrimoireState {
  open: boolean;
  sheetOpen: boolean;
  pinned: boolean;
  pinnedKey: string | null;
  history: string[];
  query: string;
  moment: GrimoireMomentInput | null;
  focusSeq: number;
}

type GrimoireAction =
  | { type: 'set_open'; open: boolean }
  | { type: 'close' }
  | { type: 'show'; key: string }
  | { type: 'back' }
  | { type: 'clear_pinned_entry' }
  | { type: 'set_pinned'; pinned: boolean }
  | { type: 'set_query'; query: string }
  | { type: 'set_moment'; moment: GrimoireMomentInput | null };

function grimoireReducer(state: GrimoireState, action: GrimoireAction): GrimoireState {
  switch (action.type) {
    case 'set_open':
      return {
        ...state,
        open: action.open,
        sheetOpen: action.open,
        focusSeq: action.open ? state.focusSeq + 1 : state.focusSeq,
      };
    case 'close':
      return {
        ...state,
        open: false,
        sheetOpen: false,
        query: '',
      };
    case 'show': {
      const nextHistory =
        state.pinnedKey && state.pinnedKey !== action.key
          ? [...state.history, state.pinnedKey]
          : state.history;
      return {
        ...state,
        open: true,
        sheetOpen: true,
        pinnedKey: action.key,
        history: nextHistory,
        query: '',
        focusSeq: state.focusSeq + 1,
      };
    }
    case 'back': {
      if (state.history.length > 0) {
        const prev = state.history[state.history.length - 1] ?? null;
        return {
          ...state,
          pinnedKey: prev,
          history: state.history.slice(0, -1),
          focusSeq: state.focusSeq + 1,
        };
      }
      return {
        ...state,
        pinnedKey: null,
        focusSeq: state.focusSeq + 1,
      };
    }
    case 'clear_pinned_entry':
      return {
        ...state,
        pinnedKey: null,
        history: [],
        focusSeq: state.focusSeq + 1,
      };
    case 'set_pinned':
      return {
        ...state,
        pinned: action.pinned,
        open: action.pinned ? true : state.open,
      };
    case 'set_query':
      return {
        ...state,
        query: action.query,
      };
    case 'set_moment': {
      if (momentsEqual(state.moment, action.moment)) {
        return state;
      }
      const screenChanged =
        state.moment !== null &&
        action.moment !== null &&
        state.moment.screen !== action.moment.screen;
      return {
        ...state,
        moment: action.moment,
        pinnedKey: screenChanged ? null : state.pinnedKey,
        history: screenChanged ? [] : state.history,
        query: screenChanged ? '' : state.query,
      };
    }
  }
}

/** Provides live Grimoire state, lazy locale loading, keyboard shortcuts, and focus management. */
export function GrimoireProvider({
  initialPinned = false,
  initialIndex = null,
  loader,
  roleOverride,
  children,
}: GrimoireProviderProps) {
  const { effectiveMode } = useViewMode();
  const { i18n } = useTranslation();
  const role = roleOverride ?? effectiveMode;
  const locale: GrimoireLocale = i18n.language.startsWith('pl') ? 'pl' : 'en';
  const panelId = useId();
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const searchTimerRef = useRef<number | null>(null);

  const [state, dispatch] = useReducer(grimoireReducer, {
    open: initialPinned,
    sheetOpen: false,
    pinned: initialPinned,
    pinnedKey: null,
    history: [],
    query: '',
    moment: null,
    focusSeq: 0,
  });

  const { index, loading, loadError, retryLoad } = useLazyGrimoireIndex(
    state.open || state.sheetOpen || state.pinned,
    locale,
    initialIndex,
    loader
  );

  const captureActiveOpener = () => {
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      openerRef.current = document.activeElement;
    }
  };

  const registerOpener = (el: HTMLElement | null) => {
    if (el) {
      openerRef.current = el;
    }
  };

  const currentScreen = state.moment?.screen ?? 'unknown';
  // A panel pinned open on a wide screen is not showing on a narrow one, where the sheet is the surface.
  const narrow = useIsNarrow();
  const visible = narrow ? state.sheetOpen : state.open;

  const toggle = (via: GrimoireOpenVia = 'trigger') => {
    const opening = !visible;
    if (opening) {
      captureActiveOpener();
      trackEvent('grimoire_open', { screen: currentScreen, via });
    }
    dispatch({ type: 'set_open', open: opening });
    if (!opening) {
      openerRef.current?.focus();
    }
  };

  const clearSearchTimer = () => {
    if (searchTimerRef.current !== null) {
      window.clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }
  };

  const close = () => {
    clearSearchTimer();
    dispatch({ type: 'close' });
    openerRef.current?.focus();
  };

  const show = (key: string, via: GrimoireOpenVia = 'info') => {
    if (!visible) {
      captureActiveOpener();
      trackEvent('grimoire_open', { screen: currentScreen, via });
    }
    dispatch({ type: 'show', key });
  };

  const back = () => {
    dispatch({ type: 'back' });
  };

  const clearPinnedEntry = () => {
    dispatch({ type: 'clear_pinned_entry' });
  };

  const setPinned = (next: boolean) => {
    writeGrimoirePinnedCookie(next);
    if (next && !state.open) {
      trackEvent('grimoire_open', { screen: currentScreen, via: 'pinned' });
    }
    dispatch({ type: 'set_pinned', pinned: next });
  };

  // Keep referentially stable in Vitest (which skips React Compiler) so useGrimoireMoment cleanup only fires on unmount.
  const setMoment = useCallback((moment: GrimoireMomentInput | null) => {
    dispatch({ type: 'set_moment', moment });
  }, []);

  const setQuery = (next: string) => {
    dispatch({ type: 'set_query', query: next });
    clearSearchTimer();
    if (index && next.trim()) {
      const count = search(index, next, role).length;
      searchTimerRef.current = window.setTimeout(() => {
        searchTimerRef.current = null;
        trackEvent('grimoire_search', { results: count });
      }, SEARCH_ANALYTICS_DEBOUNCE_MS);
    }
  };

  const { entry, results } = deriveGrimoireView(
    index,
    state.moment,
    state.pinnedKey,
    state.query,
    role
  );

  useGrimoireShortcut(toggle);
  useGrimoireFocusAndAnalytics(visible, state.focusSeq, entry?.key ?? null, titleRef);

  // One-time browser side effects: strip ?grimoire=<key> deep link on mount and clear debounce timer on unmount.
  useEffect(() => {
    const url = new URL(window.location.href);
    const key = url.searchParams.get('grimoire');
    if (key) {
      trackEvent('grimoire_open', { screen: 'link', via: 'link' });
      dispatch({ type: 'show', key });
      url.searchParams.delete('grimoire');
      window.history.replaceState(window.history.state, '', url.toString());
    }
    return () => {
      if (searchTimerRef.current !== null) {
        window.clearTimeout(searchTimerRef.current);
      }
    };
  }, []);

  const value: GrimoireContextValue = {
    open: state.open,
    sheetOpen: state.sheetOpen,
    visible,
    pinned: state.pinned,
    pinnedKey: state.pinnedKey,
    canGoBack: state.history.length > 0,
    loading,
    loadError,
    retryLoad,
    index,
    entry,
    momentValues: state.moment?.values ?? {},
    role,
    query: state.query,
    results,
    panelId,
    titleRef,
    toggle,
    close,
    show,
    back,
    clearPinnedEntry,
    setPinned,
    setQuery,
    setMoment,
    registerOpener,
  };

  return <GrimoireContext.Provider value={value}>{children}</GrimoireContext.Provider>;
}
