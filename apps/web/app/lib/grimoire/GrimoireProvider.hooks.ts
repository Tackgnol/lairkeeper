import {
  type GrimoireIndex,
  type GrimoireLocale,
  loadGrimoire,
} from '@wo/grimoire';
import { type RefObject, useCallback, useEffect, useState } from 'react';
import { trackEvent } from '../analytics';
import type { GrimoireOpenVia } from './grimoire.models';
import { isTextInputTarget } from './grimoire.utils';

export const SEARCH_ANALYTICS_DEBOUNCE_MS = 400;

/** Load the Grimoire locale chunk lazily once needed, tracking failures and supporting retry. */
export function useLazyGrimoireIndex(
  shouldLoad: boolean,
  locale: GrimoireLocale,
  initialIndex: GrimoireIndex | null,
  loader: (loc: GrimoireLocale) => Promise<GrimoireIndex> = loadGrimoire
): { index: GrimoireIndex | null; loading: boolean; loadError: boolean; retryLoad: () => void } {
  const [loaded, setLoaded] = useState<GrimoireIndex | null>(initialIndex);
  const [failedLocale, setFailedLocale] = useState<GrimoireLocale | null>(null);
  const [attempt, setAttempt] = useState(0);

  const retryLoad = useCallback(() => {
    setFailedLocale(null);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!shouldLoad) {
      return;
    }
    if (loaded && loaded.locale === locale) {
      return;
    }
    let cancelled = false;
    void loader(locale)
      .then((next) => {
        if (!cancelled) {
          setFailedLocale(null);
          setLoaded(next);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailedLocale(locale);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [shouldLoad, locale, loaded, loader, attempt]);

  const index = loaded && loaded.locale === locale ? loaded : initialIndex;
  const loadError = shouldLoad && index === null && failedLocale === locale;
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

/** Move focus to the Grimoire entry title on active open and emit entry analytics. */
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

/** Emit grimoire_search analytics only after typing pauses (no query text or campaign data). */
export function useDebouncedSearchAnalytics(
  query: string,
  resultCount: number,
  hasIndex: boolean
): void {
  useEffect(() => {
    if (!hasIndex || !query.trim()) {
      return;
    }
    const timer = window.setTimeout(() => {
      trackEvent('grimoire_search', { results: resultCount });
    }, SEARCH_ANALYTICS_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [query, resultCount, hasIndex]);
}
