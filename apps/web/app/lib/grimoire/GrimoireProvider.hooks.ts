import {
  type GrimoireIndex,
  type GrimoireLocale,
  loadGrimoire,
} from '@wo/grimoire';
import { type RefObject, useEffect, useState } from 'react';
import { trackEvent } from '~/lib/analytics';
import type { GrimoireOpenVia } from './grimoire.models';
import { isTextInputTarget } from './grimoire.utils';

export const SEARCH_ANALYTICS_DEBOUNCE_MS = 400;

interface LoadState {
  loaded: GrimoireIndex | null;
  failedLocale: GrimoireLocale | null;
  attempt: number;
}

/** Load the Grimoire locale chunk lazily when opened or pinned, tracking failures and retry attempts. */
export function useLazyGrimoireIndex(
  shouldLoad: boolean,
  locale: GrimoireLocale,
  initialIndex: GrimoireIndex | null,
  loader: (loc: GrimoireLocale) => Promise<GrimoireIndex> = loadGrimoire
): { index: GrimoireIndex | null; loading: boolean; loadError: boolean; retryLoad: () => void } {
  const [state, setState] = useState<LoadState>({
    loaded: initialIndex,
    failedLocale: null,
    attempt: 0,
  });

  const retryLoad = () => {
    setState((prev) => ({ ...prev, failedLocale: null, attempt: prev.attempt + 1 }));
  };

  useEffect(() => {
    if (!shouldLoad) {
      return;
    }
    if (state.loaded && state.loaded.locale === locale) {
      return;
    }
    let cancelled = false;
    void loader(locale)
      .then((next) => {
        if (!cancelled) {
          setState((prev) => ({ ...prev, loaded: next, failedLocale: null }));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState((prev) => ({ ...prev, failedLocale: locale }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [shouldLoad, locale, state.loaded, state.attempt, loader]);

  const index = state.loaded && state.loaded.locale === locale ? state.loaded : initialIndex;
  const loadError = shouldLoad && index === null && state.failedLocale === locale;
  const loading = shouldLoad && index === null && !loadError;
  return { index, loading, loadError, retryLoad };
}

/** Bind global "?" toggle shortcut, ignoring text inputs and modifier keys. */
export function useGrimoireShortcut(toggle: (via: GrimoireOpenVia) => void): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '?' || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      if (isTextInputTarget(event.target)) {
        return;
      }
      event.preventDefault();
      toggle('key');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [toggle]);
}

/** Sync DOM focus onto the entry title when opened/navigated and record entry view analytics. */
export function useGrimoireFocusAndAnalytics(
  open: boolean,
  focusSeq: number,
  entryKey: string | null,
  titleRef: RefObject<HTMLHeadingElement | null>
): void {
  useEffect(() => {
    if (!open || focusSeq === 0 || !entryKey) {
      return;
    }
    titleRef.current?.focus();
  }, [open, focusSeq, entryKey, titleRef]);

  useEffect(() => {
    if (!open || !entryKey) {
      return;
    }
    trackEvent('grimoire_entry', { key: entryKey });
  }, [open, entryKey]);
}
