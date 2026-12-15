// @vitest-environment jsdom
import '../../../i18n/config';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RollPanel } from './RollPanel';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('WO-054 RollPanel', () => {
  it('supports pool 0, 1, and 3 in Tell me what to roll mode and remembers mode', () => {
    const onRoll = vi.fn();
    const { rerender, unmount } = render(
      <RollPanel title="Smash" pool={0} onRoll={onRoll} />
    );

    fireEvent.click(screen.getByRole('tab', { name: /Tell me what to roll/i }));
    expect(screen.getByText(/Roll 2 dice, keep the lowest/i)).toBeTruthy();

    rerender(<RollPanel title="Skulk" pool={1} onRoll={onRoll} />);
    expect(screen.getByText(/Roll 1 die/i)).toBeTruthy();

    rerender(<RollPanel title="Tinker" pool={3} onRoll={onRoll} />);
    expect(screen.getByText(/Roll 3 dice, keep the highest/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Rolled it/i }));
    expect(onRoll).toHaveBeenCalledWith('table');

    // Mode persisted across mount
    unmount();
    render(<RollPanel title="Tinker" pool={2} onRoll={onRoll} />);
    expect(screen.getByText(/Roll 2 dice, keep the highest/i)).toBeTruthy();
  });

  it('shows DiceFaces in Roll for me mode without any outcome words', () => {
    const onRoll = vi.fn();
    render(
      <RollPanel
        title="Tinker"
        pool={2}
        result={{ dice: [2, 6], kept: 6, keptIndex: 1, twoSixes: false }}
        onRoll={onRoll}
      />
    );

    expect(screen.getByText(/Kept 6/i)).toBeTruthy();
    expect(screen.queryByText(/success|failure|mixed/i)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Roll 2d/i }));
    expect(onRoll).toHaveBeenCalledWith('app');
  });
});
