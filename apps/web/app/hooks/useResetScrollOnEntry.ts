import { type RefObject, useEffect } from 'react';

/** Reset a scroll container to the top whenever the displayed Grimoire entry key changes. */
export function useResetScrollOnEntry(
  scrollRef: RefObject<HTMLDivElement | null>,
  entryKey: string | null | undefined
): void {
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [scrollRef, entryKey]);
}
