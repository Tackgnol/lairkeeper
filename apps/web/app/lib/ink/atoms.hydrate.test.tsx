// @vitest-environment jsdom
import { act } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { InkButton } from '../../components/atoms/InkButton/InkButton';
import { InkClock } from '../../components/atoms/InkClock/InkClock';
import { InkPip } from '../../components/atoms/InkPip/InkPip';
import { InkSelect } from '../../components/atoms/InkSelect/InkSelect';
import { TickBox } from '../../components/atoms/TickBox/TickBox';
import { WriteInLine } from '../../components/atoms/WriteInLine/WriteInLine';

const CASES = [
  {
    name: 'InkClock',
    render: () => <InkClock name="War Room" size={6} filled={3} seedKey="hyd-clock" />,
  },
  {
    name: 'TickBox',
    render: () => <TickBox label="Bloodied" isSelected seedKey="hyd-tick" />,
  },
  {
    name: 'InkButton',
    render: () => (
      <InkButton variant="dashed" seedKey="hyd-btn">
        Add
      </InkButton>
    ),
  },
  {
    name: 'InkSelect',
    render: () => (
      <InkSelect
        name="plan"
        ariaLabel="Plan"
        defaultValue="stealth"
        seedKey="hyd-select"
        options={[
          { value: 'stealth', label: 'Stealth' },
          { value: 'assault', label: 'Assault' },
        ]}
      />
    ),
  },
  {
    name: 'WriteInLine',
    render: () => (
      <WriteInLine
        name="lair"
        aria-label="Lair"
        defaultValue="The Gnawing Deep"
        seedKey="hyd-write"
      />
    ),
  },
  {
    name: 'InkPip',
    render: () => <InkPip filled accent="ink" seedKey="hyd-pip" />,
  },
];

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Rough.js atoms client hydration (Step 7.3)', () => {
  for (const item of CASES) {
    it(`hydrates ${item.name} server HTML with zero mismatch warnings`, async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const recoverableErrors: unknown[] = [];

      const html = renderToString(item.render());
      const container = document.createElement('div');
      container.innerHTML = html;
      document.body.appendChild(container);

      let root: ReturnType<typeof hydrateRoot> | null = null;
      await act(async () => {
        root = hydrateRoot(container, item.render(), {
          onRecoverableError: (err) => {
            recoverableErrors.push(err);
          },
        });
      });

      expect(recoverableErrors).toEqual([]);
      expect(errorSpy).not.toHaveBeenCalled();
      expect(warnSpy).not.toHaveBeenCalled();

      await act(async () => {
        root?.unmount();
      });
      container.remove();
    });
  }
});
