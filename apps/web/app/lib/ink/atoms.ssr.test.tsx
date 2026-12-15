// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { InkButton } from '../../components/atoms/InkButton/InkButton';
import { InkClock } from '../../components/atoms/InkClock/InkClock';
import { InkPip } from '../../components/atoms/InkPip/InkPip';
import { InkSelect } from '../../components/atoms/InkSelect/InkSelect';
import { TickBox } from '../../components/atoms/TickBox/TickBox';
import { WriteInLine } from '../../components/atoms/WriteInLine/WriteInLine';

const CASES = [
  {
    name: 'InkClock',
    render: () => <InkClock name="War Room" size={6} filled={3} seedKey="ssr-clock" />,
  },
  {
    name: 'TickBox',
    render: () => <TickBox label="Bloodied" isSelected seedKey="ssr-tick" />,
  },
  {
    name: 'InkButton',
    render: () => (
      <InkButton variant="primary" seedKey="ssr-btn">
        Roll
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
        seedKey="ssr-select"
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
        seedKey="ssr-write"
      />
    ),
  },
  {
    name: 'InkPip',
    render: () => <InkPip filled accent="blood" seedKey="ssr-pip" />,
  },
];

describe('Rough.js atoms SSR determinism (Step 7.2)', () => {
  for (const item of CASES) {
    it(`renders ${item.name} twice on Node with identical HTML and SVG paths`, () => {
      const first = renderToString(item.render());
      const second = renderToString(item.render());
      expect(first).toBe(second);
      expect(first).toContain('<svg');
      expect(first).toContain('<path');
    });
  }
});
