// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InkClock } from './InkClock';

afterEach(() => cleanup());

describe('WO-052 InkClock', () => {
  it('renders accessible label and handles tap-to-tick', () => {
    const onTick = vi.fn();
    render(<InkClock name="War Room" size={8} filled={5} interactive onTick={onTick} />);
    const btn = screen.getByRole('button', { name: 'War Room, 5 of 8' });
    fireEvent.click(btn);
    expect(onTick).toHaveBeenCalledTimes(1);
  });
});
