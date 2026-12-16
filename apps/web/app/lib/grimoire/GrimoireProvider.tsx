import {
  type GrimoireLocale,
  canRoleViewEntry,
  renderLines,
  resolveEntry,
  search,
} from '@wo/grimoire';
import { useCallback, useEffect, useId, useMemo, useReducer, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { trackEvent } from '../analytics';
import { useViewMode } from '../view-mode';
import {
  useDebouncedSearchAnalytics,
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
import { momentsEqual } from './grimoire.utils';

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
  | { type: 'toggle' }
  | { type: 'close' }
  | { type: 'show'; key: string }
  | { type: 'back' }
  | { type: 'clear_pinned_entry' }
  | { type: 'set_pinned'; pinned: boolean }
  | { type: 'set_query'; query: string }
  | { type: 'set_moment'; moment: GrimoireMomentInput | null };

function grimoireReducer(state: GrimoireState, action: GrimoireAction): GrimoireState {
  switch (action.type) {
    case 'toggle': {
      const nextOpen = !state.open;
      return {
        ...state,
        open: nextOpen,
        sheetOpen: nextOpen,
        focusSeq: nextOpen ? state.focusSeq + 1 : state.focusSeq,
      };
    }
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

  const captureActiveOpener = useCallback(() => {
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      openerRef.current = document.activeElement;
    }
  }, []);

  const registerOpener = useCallback((el: HTMLElement | null) => {
    if (el) {
      openerRef.current = el;
    }
  }, []);

  const currentScreen = state.moment?.screen ?? 'unknown';

  const toggle = useCallback(
    (via: GrimoireOpenVia = 'trigger') => {
      const opening = !state.open;
      if (opening) {
        captureActiveOpener();
        trackEvent('grimoire_open', {
          screen: currentScreen,
          via,
        });
      }
      dispatch({ type: 'toggle' });
      if (!opening) {
        openerRef.current?.focus();
      }
    },
    [captureActiveOpener, currentScreen, state.open]
  );

  const close = useCallback(() => {
    dispatch({ type: 'close' });
    openerRef.current?.focus();
  }, []);

  const show = useCallback(
    (key: string, via: GrimoireOpenVia = 'info') => {
      if (!state.open) {
        captureActiveOpener();
        trackEvent('grimoire_open', {
          screen: currentScreen,
          via,
        });
      }
      dispatch({ type: 'show', key });
    },
    [captureActiveOpener, currentScreen, state.open]
  );

  const back = useCallback(() => {
    dispatch({ type: 'back' });
  }, []);

  const clearPinnedEntry = useCallback(() => {
    dispatch({ type: 'clear_pinned_entry' });
  }, []);

  const setPinned = useCallback(
    (next: boolean) => {
      writeGrimoirePinnedCookie(next);
      if (next && !state.open) {
        trackEvent('grimoire_open', {
          screen: currentScreen,
          via: 'pinned',
        });
      }
      dispatch({ type: 'set_pinned', pinned: next });
    },
    [currentScreen, state.open]
  );

  const setMoment = useCallback((moment: GrimoireMomentInput | null) => {
    dispatch({ type: 'set_moment', moment });
  }, []);

  const resolvedEntry = useMemo(() => {
    if (!index || !state.moment) {
      return null;
    }
    return resolveEntry(index, {
      screen: state.moment.screen,
      step: state.moment.step,
      role,
      state: state.moment.state,
    });
  }, [index, state.moment, role]);

  const entry = useMemo(() => {
    if (!index) {
      return null;
    }
    if (state.pinnedKey) {
      const candidate = index.entries.get(state.pinnedKey);
      if (candidate && canRoleViewEntry(candidate, role)) {
        return candidate;
      }
    }
    return resolvedEntry;
  }, [index, state.pinnedKey, role, resolvedEntry]);

  const lines = useMemo(() => {
    if (!entry) {
      return [];
    }
    return renderLines(entry, role, state.moment?.values ?? {});
  }, [entry, role, state.moment]);

  const results = useMemo(() => {
    if (!index || !state.query.trim()) {
      return [];
    }
    return search(index, state.query, role);
  }, [index, state.query, role]);

  const setQuery = useCallback((next: string) => {
    dispatch({ type: 'set_query', query: next });
  }, []);

  useGrimoireShortcut(toggle);
  useDebouncedSearchAnalytics(state.query, results.length, index !== null);
  useGrimoireFocusAndAnalytics(
    state.open || state.sheetOpen,
    state.focusSeq,
    entry?.key ?? null,
    titleRef
  );

  useEffect(() => {
    const url = new URL(window.location.href);
    const key = url.searchParams.get('grimoire');
    if (!key) {
      return;
    }
    trackEvent('grimoire_open', { screen: 'link', via: 'link' });
    dispatch({ type: 'show', key });
    url.searchParams.delete('grimoire');
    window.history.replaceState(window.history.state, '', url.toString());
  }, []);

  const value = useMemo<GrimoireContextValue>(
    () => ({
      open: state.open,
      sheetOpen: state.sheetOpen,
      pinned: state.pinned,
      pinnedKey: state.pinnedKey,
      canGoBack: state.history.length > 0,
      loading,
      loadError,
      retryLoad,
      index,
      entry,
      lines,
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
    }),
    [
      state.open,
      state.sheetOpen,
      state.pinned,
      state.pinnedKey,
      state.history.length,
      state.query,
      loading,
      loadError,
      retryLoad,
      index,
      entry,
      lines,
      role,
      results,
      panelId,
      toggle,
      close,
      show,
      back,
      clearPinnedEntry,
      setPinned,
      setQuery,
      setMoment,
      registerOpener,
    ]
  );

  return <GrimoireContext.Provider value={value}>{children}</GrimoireContext.Provider>;
}
