// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { ROLE } from '@wo/contracts';
import { type GrimoireEntry, buildGrimoireIndex } from '@wo/grimoire';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { useState } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../../i18n/config';
import * as analyticsModule from '../analytics';
import { GrimoireLoadError } from '../../components/molecules/GrimoireLoadError/GrimoireLoadError';
import { GrimoireEntryView } from '../../components/organisms/GrimoireEntryView/GrimoireEntryView';
import { GrimoireInfoMark } from '../../components/organisms/GrimoireInfoMark/GrimoireInfoMark';
import { GrimoirePanel } from '../../components/organisms/GrimoirePanel/GrimoirePanel';
import { GrimoireSearch } from '../../components/organisms/GrimoireSearch/GrimoireSearch';
import { GrimoireSheet } from '../../components/organisms/GrimoireSheet/GrimoireSheet';
import { GrimoireTrigger } from '../../components/organisms/GrimoireTrigger/GrimoireTrigger';
import {
  GrimoireProvider,
  readGrimoirePinnedFromCookieHeader,
  resolveRelatedItems,
  useGrimoire,
  useGrimoireMoment,
} from './index';

const RAID_OVERVIEW: GrimoireEntry = {
  key: 'raid-overview',
  title: 'Raiding',
  crumb: ['Raids'],
  appliesTo: [{ screen: 'raid' }],
  priority: 0,
  now: {
    gm: ['GM overview guidance.'],
    player: ['Player overview guidance.'],
  },
  values: [],
  rule: {
    quote: 'The players choose a goal and a target.',
    source: { doc: 'Rules Reference 1.4', page: 3 },
  },
  gm: 'GM-only engagement factors.',
  related: ['raid-ambush', 'loot-dice'],
  keywords: ['raid'],
};

const RAID_AMBUSH: GrimoireEntry = {
  key: 'raid-ambush',
  title: 'Ambush',
  crumb: ['Raids', 'Planning', 'Ambush'],
  appliesTo: [{ screen: 'raid', state: { plan: 'ambush' } }],
  priority: 0,
  now: {
    gm: ['GM ambush instructions.'],
    player: ['Player ambush instructions.'],
  },
  values: [],
  rule: {
    quote: 'Ambush: hit them when they least expect it.',
    list: ['Why is their guard down?'],
    source: { doc: 'Rules Reference 1.4', page: 3 },
  },
  gm: 'GM-only blowback judge note.',
  related: ['raid-overview', 'loot-dice'],
  keywords: ['ambush'],
};

const LOOT_DICE: GrimoireEntry = {
  key: 'loot-dice',
  title: 'Loot dice',
  crumb: ['Raids', 'Loot dice'],
  appliesTo: [],
  priority: 0,
  now: {
    gm: ['GM loot dice line.'],
    player: ['Player loot dice line.'],
  },
  values: [],
  rule: {
    quote: 'During a raid, you start at 0d and take +1d for each source.',
    source: { doc: 'Rules Reference 1.4', page: 3 },
  },
  related: ['raid-overview'],
  keywords: ['loot'],
};

const FIXTURE_INDEX = buildGrimoireIndex({
  '../content/en/raid-overview.json': { default: RAID_OVERVIEW },
  '../content/en/raid-ambush.json': { default: RAID_AMBUSH },
  '../content/en/loot-dice.json': { default: LOOT_DICE },
});

function TestGrimoireHarness({ initialPlan }: { initialPlan?: string }) {
  const [plan, setPlan] = useState<string | undefined>(initialPlan);
  const grimoire = useGrimoire();
  useGrimoireMoment({
    screen: 'raid',
    state: plan ? { plan } : undefined,
  });

  const related = resolveRelatedItems(grimoire.entry, grimoire.index, grimoire.role);

  return (
    <div>
      <input aria-label="Notes" type="text" />
      <button type="button" onClick={() => setPlan('ambush')}>
        Pick ambush
      </button>
      <button type="button" onClick={() => setPlan(undefined)}>
        Clear plan
      </button>
      <GrimoireTrigger variant="labelled" />
      <GrimoireInfoMark entryKey="loot-dice" entryTitle="Loot dice" />
      {grimoire.open ? (
        <GrimoirePanel
          id={grimoire.panelId}
          pinned={grimoire.pinned}
          onPinnedChange={grimoire.setPinned}
          onClose={grimoire.close}
          entryKey={grimoire.entry?.key ?? null}
          search={
            <GrimoireSearch
              query={grimoire.query}
              results={grimoire.results}
              onQueryChange={grimoire.setQuery}
              onSelectEntry={(key) => grimoire.show(key, 'info')}
            />
          }
        >
          {grimoire.query.trim() ? null : grimoire.loadError ? (
            <GrimoireLoadError onRetry={grimoire.retryLoad} />
          ) : grimoire.loading || !grimoire.entry ? (
            <p>Opening the Grimoire…</p>
          ) : (
            <GrimoireEntryView
              entry={grimoire.entry}
              role={grimoire.role}
              values={grimoire.momentValues}
              relatedItems={related}
              navigation={
                grimoire.pinnedKey
                  ? {
                      onBack: grimoire.canGoBack ? grimoire.back : undefined,
                      onBackToNow: grimoire.clearPinnedEntry,
                    }
                  : undefined
              }
              titleRef={grimoire.titleRef}
              onSelectRelated={(key) => grimoire.show(key, 'info')}
            />
          )}
        </GrimoirePanel>
      ) : null}
    </div>
  );
}

describe('G2.6 Grimoire UI', () => {
  beforeEach(() => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('omits GmNote and GM lines from player and table HTML while rendering them for gm', () => {
    const playerRender = render(<GrimoireEntryView entry={RAID_AMBUSH} role={ROLE.Player} />);
    expect(playerRender.container.innerHTML).not.toContain('GM-only blowback judge note.');
    expect(playerRender.container.innerHTML).not.toContain('GM ambush instructions.');
    expect(playerRender.container.innerHTML).not.toContain('For the GM');
    expect(playerRender.container.innerHTML).toContain('Player ambush instructions.');
    playerRender.unmount();

    const tableRender = render(<GrimoireEntryView entry={RAID_AMBUSH} role={ROLE.Table} />);
    expect(tableRender.container.innerHTML).not.toContain('GM-only blowback judge note.');
    expect(tableRender.container.innerHTML).not.toContain('GM ambush instructions.');
    expect(tableRender.container.innerHTML).not.toContain('For the GM');
    expect(tableRender.container.innerHTML).toContain('Player ambush instructions.');
    tableRender.unmount();

    const gmRender = render(<GrimoireEntryView entry={RAID_AMBUSH} role={ROLE.Gm} />);
    expect(gmRender.container.innerHTML).toContain('GM-only blowback judge note.');
    expect(gmRender.container.innerHTML).toContain('GM ambush instructions.');
    expect(gmRender.container.innerHTML).toContain('For the GM');
  });

  it('swaps entry when state.plan changes and keeps a pinned entry until Back to now', () => {
    render(
      <GrimoireProvider initialIndex={FIXTURE_INDEX} roleOverride={ROLE.Gm}>
        <TestGrimoireHarness />
      </GrimoireProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /^Grimoire$/i }));
    expect(screen.getByRole('heading', { level: 2, name: 'Raiding' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Pick ambush' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Ambush' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Grimoire: Loot dice' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Loot dice' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear plan' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Loot dice' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Back to now' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Raiding' })).toBeInTheDocument();
  });

  it('toggles with the ? key, ignores ? inside inputs, and manages focus on open/close', () => {
    render(
      <GrimoireProvider initialIndex={FIXTURE_INDEX} roleOverride={ROLE.Gm}>
        <TestGrimoireHarness initialPlan="ambush" />
      </GrimoireProvider>
    );

    const input = screen.getByLabelText('Notes');
    input.focus();
    fireEvent.keyDown(input, { key: '?' });
    expect(screen.queryByRole('complementary', { name: 'Grimoire' })).not.toBeInTheDocument();

    const trigger = screen.getByRole('button', { name: /^Grimoire$/i });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: '?' });

    const title = screen.getByRole('heading', { level: 2, name: 'Ambush' });
    expect(title).toHaveFocus();

    fireEvent.keyDown(title, { key: 'Escape' });
    expect(screen.queryByRole('complementary', { name: 'Grimoire' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('opens the sheet on the first press on a narrow viewport even when the panel is pinned', () => {
    const matchMedia = vi.fn((query: string) => ({
      matches: true,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal('matchMedia', matchMedia);
    try {
      function VisibleProbe() {
        const grimoire = useGrimoire();
        return <output aria-label="visible">{String(grimoire.visible)}</output>;
      }
      render(
        <GrimoireProvider initialPinned initialIndex={FIXTURE_INDEX} roleOverride={ROLE.Player}>
          <GrimoireTrigger variant="icon" />
          <VisibleProbe />
        </GrimoireProvider>
      );

      const trigger = screen.getByRole('button', { name: /^Grimoire$/i });
      expect(screen.getByLabelText('visible')).toHaveTextContent('false');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');

      fireEvent.click(trigger);
      expect(screen.getByLabelText('visible')).toHaveTextContent('true');
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('renders open on SSR when wo_grimoire_pinned=1 and hydrates without mismatch', () => {
    expect(readGrimoirePinnedFromCookieHeader('other=2; wo_grimoire_pinned=1')).toBe(true);
    expect(readGrimoirePinnedFromCookieHeader('other=2')).toBe(false);

    const ssrHtml = renderToString(
      <GrimoireProvider initialPinned initialIndex={FIXTURE_INDEX} roleOverride={ROLE.Gm}>
        <TestGrimoireHarness initialPlan="ambush" />
      </GrimoireProvider>
    );
    expect(ssrHtml).toContain('aria-label="Grimoire"');

    const container = document.createElement('div');
    container.innerHTML = ssrHtml;
    document.body.appendChild(container);

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let root: ReturnType<typeof hydrateRoot> | null = null;
    act(() => {
      root = hydrateRoot(
        container,
        <GrimoireProvider initialPinned initialIndex={FIXTURE_INDEX} roleOverride={ROLE.Gm}>
          <TestGrimoireHarness initialPlan="ambush" />
        </GrimoireProvider>
      );
    });

    expect(errorSpy).not.toHaveBeenCalled();
    act(() => {
      root?.unmount();
    });
    container.remove();
  });

  it('passes axe accessibility checks on desktop panel and phone sheet', async () => {
    const desktop = render(
      <main>
        <h1>Plan a raid</h1>
        <GrimoirePanel
          id="axe-panel"
          pinned={false}
          onPinnedChange={() => {}}
          onClose={() => {}}
          entryKey="raid-ambush"
          search={
            <GrimoireSearch
              query=""
              results={[]}
              onQueryChange={() => {}}
              onSelectEntry={() => {}}
            />
          }
        >
          <GrimoireEntryView
            entry={RAID_AMBUSH}
            role={ROLE.Gm}
            relatedItems={[{ key: 'loot-dice', title: 'Loot dice' }]}
            onSelectRelated={() => {}}
          />
        </GrimoirePanel>
      </main>
    );

    const desktopAxe = await axe.run(desktop.container, {
      rules: { 'color-contrast': { enabled: false } },
    });
    const desktopSevere = desktopAxe.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical'
    );
    expect(desktopSevere).toEqual([]);
    desktop.unmount();

    const phone = render(
      <GrimoireSheet
        id="axe-sheet"
        isOpen
        onOpenChange={() => {}}
        entryKey="raid-ambush"
        inlinePreview
        search={
          <GrimoireSearch query="" results={[]} onQueryChange={() => {}} onSelectEntry={() => {}} />
        }
      >
        <GrimoireEntryView
          entry={RAID_AMBUSH}
          role={ROLE.Player}
          relatedItems={[{ key: 'loot-dice', title: 'Loot dice' }]}
          onSelectRelated={() => {}}
        />
      </GrimoireSheet>
    );

    const phoneAxe = await axe.run(phone.container, {
      rules: { 'color-contrast': { enabled: false } },
    });
    const phoneSevere = phoneAxe.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical'
    );
    expect(phoneSevere).toEqual([]);
  });

  it('shows a retryable error state when loading fails and recovers on Try again', async () => {
    let attempts = 0;
    const flakyLoader = vi.fn(async () => {
      attempts += 1;
      if (attempts === 1) {
        throw new Error('offline');
      }
      return FIXTURE_INDEX;
    });

    render(
      <GrimoireProvider loader={flakyLoader} roleOverride={ROLE.Gm}>
        <TestGrimoireHarness initialPlan="ambush" />
      </GrimoireProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /^Grimoire$/i }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Could not open the Grimoire.');

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Ambush' })).toBeInTheDocument();
    expect(flakyLoader).toHaveBeenCalledTimes(2);
  });

  it('debounces grimoire_search analytics until typing pauses and never sends query text', () => {
    vi.useFakeTimers();
    const trackSpy = vi.spyOn(analyticsModule, 'trackEvent');

    render(
      <GrimoireProvider initialIndex={FIXTURE_INDEX} roleOverride={ROLE.Gm}>
        <TestGrimoireHarness initialPlan="ambush" />
      </GrimoireProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /^Grimoire$/i }));
    const searchInput = screen.getByRole('searchbox', { name: 'Search the rules' });

    fireEvent.change(searchInput, { target: { value: 'l' } });
    fireEvent.change(searchInput, { target: { value: 'lo' } });
    fireEvent.change(searchInput, { target: { value: 'loo' } });
    fireEvent.change(searchInput, { target: { value: 'loot' } });

    const beforePause = trackSpy.mock.calls.filter(([name]) => name === 'grimoire_search');
    expect(beforePause).toHaveLength(0);

    act(() => {
      vi.advanceTimersByTime(450);
    });

    const afterPause = trackSpy.mock.calls.filter(([name]) => name === 'grimoire_search');
    expect(afterPause).toHaveLength(1);
    expect(afterPause[0]).toEqual(['grimoire_search', { results: 1 }]);

    vi.useRealTimers();
  });
});
