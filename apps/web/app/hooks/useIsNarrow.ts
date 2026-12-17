import { useSyncExternalStore } from 'react';

/** Mirrors the `--narrow` breakpoint documented in styles/tokens.css; keep the two in step. */
export const NARROW_MEDIA_QUERY = '(max-width: 640px)';

// Node and jsdom lack matchMedia; treat them as wide.
const query = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(NARROW_MEDIA_QUERY)
    : null;

function subscribe(onChange: () => void) {
  const mql = query();
  mql?.addEventListener('change', onChange);
  return () => mql?.removeEventListener('change', onChange);
}

/** True on phone-width viewports. Server render assumes wide, so narrow-only UI must tolerate a post-hydration swap. */
export function useIsNarrow(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => query()?.matches ?? false,
    () => false
  );
}
