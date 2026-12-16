import {
  type GrimoireIndex,
  type GrimoireLocale,
  loadGrimoire,
} from '@wo/grimoire';
import { type RefObject, useEffect, useState } from 'react';
import { trackEvent } from '../analytics';
import type { GrimoireOpenVia } from './grimoire.models';
import { isTextInputTarget } from './grimoire.utils';

/** Load the Grimoire locale chunk lazily once needed (first open, or on mount when pinned). */
export function useLazyGrimoireIndex(
  shouldLoad: boolean,
  locale: GrimoireLocale,
  initialIndex: GrimoireIndex | null
): { index: GrimoireIndex | null; loading: boolean } {
  const [loaded, setLoaded] = useState<GrimoireIndex | null>(initialIndex);

  useEffect(() => {
    if (!shouldLoad) {
      return;
    }
    if (loaded && loaded.locale === locale) {
      return;
    }
    let cancelled = false;
    void loadGrimoire(locale).then((next) => {
      if (!cancelled) {
        setLoaded(next);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [shouldLoad, locale, loaded]);

  const index = loaded && loaded.locale === locale ? loaded : initialIndex;
  const loading = shouldLoad && index === null;
  return { index, loading };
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
    const id = window.requestAnimationFrame(() => {
      titleRef.current?.focus();
    });
    return () => {
      window.cancelAnimationFrame(id);
    };
  }, [open, focusSeq, entryKey, titleRef]);

  useEffect(() => {
    if (!open || !entryKey) {
      return;
    }
    trackEvent('grimoire_entry', { key: entryKey });
  }, [open, entryKey]);
}
