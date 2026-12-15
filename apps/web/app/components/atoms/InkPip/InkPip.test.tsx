// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InkPip } from './InkPip';

afterEach(() => cleanup());

describe('InkPip Rough.js separate outline and fill (Step 5.6)', () => {
  it('leaves outline d unchanged when toggling filled and updates aria-pressed', () => {
    const onPress = vi.fn();
    const view = render(
      <InkPip
        filled={false}
        accent="blood"
        seedKey="pip-test-1"
        ariaLabel="Set Tinker to 1"
        onPress={onPress}
      />
    );

    const btn = screen.getByRole('button', { name: 'Set Tinker to 1' });
    expect(btn.getAttribute('aria-pressed')).toBe('false');

    const unfilledPaths = Array.from(view.container.querySelectorAll('path'));
    expect(unfilledPaths).toHaveLength(1);
    const unfilledOutlineD = unfilledPaths[0]?.getAttribute('d');
    expect(unfilledOutlineD).toBeTruthy();

    view.rerender(
      <InkPip
        filled
        accent="blood"
        seedKey="pip-test-1"
        ariaLabel="Set Tinker to 1"
        onPress={onPress}
      />
    );

    expect(btn.getAttribute('aria-pressed')).toBe('true');
    const filledPaths = Array.from(view.container.querySelectorAll('path'));
    expect(filledPaths).toHaveLength(2);
    expect(filledPaths[0]?.getAttribute('class')).toContain('wo-ink-fill-blood');
    expect(filledPaths[1]?.getAttribute('d')).toBe(unfilledOutlineD);
    expect(filledPaths[1]?.getAttribute('class')).toContain('wo-ink-stroke-blood');
  });
});
