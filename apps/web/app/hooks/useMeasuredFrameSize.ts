import { useEffect, useState, type RefObject } from 'react';

export interface MeasuredFrameSize {
  width: number;
  height: number;
}

/** Observe an element's border-box dimensions via ResizeObserver while enabled; returns null until measured. */
export function useMeasuredFrameSize<T extends HTMLElement>(
  ref: RefObject<T | null>,
  enabled: boolean
): MeasuredFrameSize | null {
  const [measuredSize, setMeasuredSize] = useState<MeasuredFrameSize | null>(null);

  useEffect(() => {
    if (!enabled || typeof ResizeObserver === 'undefined') {
      return;
    }
    const element = ref.current;
    if (!element) {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      const borderBox = entry?.borderBoxSize?.[0];
      const nextWidth = Math.round(borderBox?.inlineSize || element.offsetWidth);
      const nextHeight = Math.round(borderBox?.blockSize || element.offsetHeight);
      if (nextWidth <= 0 || nextHeight <= 0) {
        return;
      }
      setMeasuredSize((prev) =>
        prev && prev.width === nextWidth && prev.height === nextHeight
          ? prev
          : { width: nextWidth, height: nextHeight }
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, enabled]);

  return enabled ? measuredSize : null;
}
