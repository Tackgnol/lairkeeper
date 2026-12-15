// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InkButton } from './InkButton';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('InkButton frame sizing', () => {
  it('uses 160x46 by default, 640x46 for fullWidth SSR default, and 36x36 for square', () => {
    const regular = render(<InkButton variant="secondary">Normal</InkButton>);
    expect(regular.container.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 160 46');
    regular.unmount();

    const full = render(
      <InkButton variant="primary" fullWidth seedKey="roll-btn">
        Roll 2d
      </InkButton>
    );
    expect(full.container.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 640 46');
    full.unmount();

    const sq = render(
      <InkButton variant="secondary" square ariaLabel="Zoom in">
        +
      </InkButton>
    );
    expect(sq.container.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 36 36');
  });

  it('redraws a fullWidth button at its observed ResizeObserver size with the same seed', () => {
    let callback: ResizeObserverCallback | null = null;
    class MockResizeObserver {
      constructor(cb: ResizeObserverCallback) {
        callback = cb;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', MockResizeObserver);

    const view = render(
      <InkButton variant="primary" fullWidth seedKey="roll-btn">
        Roll 2d
      </InkButton>
    );

    expect(view.container.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 640 46');

    act(() => {
      callback?.(
        [
          {
            borderBoxSize: [{ inlineSize: 1080, blockSize: 46 }],
          } as unknown as ResizeObserverEntry,
        ],
        {} as ResizeObserver
      );
    });

    expect(view.container.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 1080 46');
  });
});
