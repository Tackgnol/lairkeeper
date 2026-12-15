// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { InkClock } from './InkClock';

afterEach(() => cleanup());

describe('InkClock Rough.js stability (Step 7.4)', () => {
  it('changing filled from 3 to 4 changes only fill classes while every path d stays identical', () => {
    const first = render(<InkClock name="War Room" size={8} filled={3} seedKey="clock-stable" />);
    const firstPaths = Array.from(first.container.querySelectorAll('path')).map((el) => ({
      d: el.getAttribute('d'),
      className: el.getAttribute('class'),
    }));

    first.rerender(<InkClock name="War Room" size={8} filled={4} seedKey="clock-stable" />);
    const secondPaths = Array.from(first.container.querySelectorAll('path')).map((el) => ({
      d: el.getAttribute('d'),
      className: el.getAttribute('class'),
    }));

    expect(secondPaths).toHaveLength(firstPaths.length);
    expect(secondPaths.map((p) => p.d)).toEqual(firstPaths.map((p) => p.d));

    const classDiffs = secondPaths.filter((p, idx) => p.className !== firstPaths[idx]?.className);
    expect(classDiffs.length).toBeGreaterThan(0);
    expect(classDiffs.every((p) => p.className?.includes('wo-ink-fill-blood'))).toBe(true);
  });
});
