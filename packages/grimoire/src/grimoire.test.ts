import { ROLE } from '@wo/contracts';
import { beforeEach, describe, expect, it } from 'vitest';
import type { GrimoireEntry, RawGrimoireModules } from './entry.models.js';
import { SCREEN_IDS } from './entry.schemas.js';
import { renderLines } from './lines.js';
import {
  buildGrimoireIndex,
  clearGrimoireCache,
  createGrimoireLoader,
  extractPlaceholders,
  loadGrimoire,
} from './load.js';
import { isOverviewMoment, resolveEntry } from './resolve.js';
import { search } from './search.js';

function makeEntry(overrides: Partial<GrimoireEntry> & { key: string }): GrimoireEntry {
  return {
    title: overrides.key,
    crumb: ['Test'],
    appliesTo: [],
    priority: 0,
    now: {
      gm: ['GM line.'],
      player: ['Player line.'],
    },
    values: [],
    rule: {
      quote: 'Quoted rule text.',
      source: { doc: 'Rules Reference 1.4', page: 1 },
    },
    related: [],
    keywords: [],
    ...overrides,
  };
}

function modulesFrom(entries: readonly GrimoireEntry[]): RawGrimoireModules {
  const map: Record<string, { default: GrimoireEntry }> = {};
  for (const entry of entries) {
    map[`../content/en/${entry.key}.json`] = { default: entry };
  }
  return map;
}

describe('G1.6 Grimoire content integrity', () => {
  beforeEach(() => {
    clearGrimoireCache();
  });

  it('parses every English content file with unique keys matching filenames', async () => {
    const index = await loadGrimoire('en');
    expect(index.list.length).toBeGreaterThanOrEqual(SCREEN_IDS.length);
    expect(index.entries.size).toBe(index.list.length);
  });

  it('has every related key pointing to an existing entry', async () => {
    const index = await loadGrimoire('en');
    const missing: string[] = [];
    for (const entry of index.list) {
      for (const rel of entry.related) {
        if (!index.entries.has(rel)) {
          missing.push(`${entry.key} -> ${rel}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('lists every {placeholder} in now inside values, and the reverse', async () => {
    const index = await loadGrimoire('en');
    for (const entry of index.list) {
      const used = extractPlaceholders(entry);
      const declared = [...new Set(entry.values)].sort();
      expect(used, `placeholder mismatch in ${entry.key}`).toEqual(declared);
    }
  });

  it('has exactly one overview entry (only screen in appliesTo) per ScreenId', async () => {
    const index = await loadGrimoire('en');
    for (const screen of SCREEN_IDS) {
      const matches = index.list.filter((entry) =>
        entry.appliesTo.some((moment) => moment.screen === screen && isOverviewMoment(moment))
      );
      expect(
        matches.map((e) => e.key),
        `expected exactly one overview entry for screen "${screen}"`
      ).toHaveLength(1);
    }
  });

  it('resolves a valid entry on every screen for gm, player, and table and enforces Now voice rules', async () => {
    const index = await loadGrimoire('en');
    expect(index.list.length).toBeGreaterThanOrEqual(115);

    for (const screen of SCREEN_IDS) {
      for (const role of [ROLE.Gm, ROLE.Player, ROLE.Table] as const) {
        const resolved = resolveEntry(index, { screen, role });
        expect(resolved, `no entry resolved for ${screen} (${role})`).not.toBeNull();
      }
    }

    for (const entry of index.list) {
      const allNow = [
        ...(entry.now.gm ?? []),
        ...(entry.now.player ?? []),
        ...(entry.now.table ?? []),
      ];
      for (const line of allNow) {
        expect(line, `exclamation mark in ${entry.key}: ${line}`).not.toContain('!');
        expect(line, `forbidden filler word in ${entry.key}: ${line}`).not.toMatch(
          /\b(simply|just)\b/i
        );
      }
    }
  });

  it('throws with file name when a content file is invalid or key mismatches filename', () => {
    expect(() =>
      buildGrimoireIndex({
        '../content/en/broken-entry.json': { default: { key: 'broken-entry' } },
      })
    ).toThrow(/broken-entry\.json/);

    const valid = makeEntry({ key: 'wrong-key' });
    expect(() =>
      buildGrimoireIndex({
        '../content/en/expected-key.json': { default: valid },
      })
    ).toThrow(/expected-key\.json/);
  });

  it('falls back per entry to English for Polish and marks untranslated: true', async () => {
    const enIndex = await loadGrimoire('en');
    const plIndex = await loadGrimoire('pl');
    expect(plIndex.list.length).toBe(enIndex.list.length);
    for (const entry of plIndex.list) {
      expect(entry.untranslated).toBe(true);
    }
  });

  it('evicts a rejected load from the cache so a subsequent call retries and succeeds', async () => {
    let calls = 0;
    const loader = createGrimoireLoader(async () => {
      calls += 1;
      if (calls === 1) {
        throw new Error('chunk network error');
      }
      return modulesFrom([makeEntry({ key: 'raid-overview', appliesTo: [{ screen: 'raid' }] })]);
    });

    await expect(loader.load('en')).rejects.toThrow(/chunk network error/);
    const recovered = await loader.load('en');
    expect(calls).toBe(2);
    expect(recovered.entries.has('raid-overview')).toBe(true);
  });
});

describe('G1.6 resolveEntry', () => {
  it('resolves raid-ambush for Ambush moment and raid-overview when no plan is picked', async () => {
    const index = await loadGrimoire('en');
    const ambush = resolveEntry(index, {
      screen: 'raid',
      step: 'raiding.choose_plan',
      role: ROLE.Gm,
      state: { plan: 'ambush' },
    });
    expect(ambush?.key).toBe('raid-ambush');

    const overview = resolveEntry(index, {
      screen: 'raid',
      step: 'raiding.choose_plan',
      role: ROLE.Gm,
      state: {},
    });
    expect(overview?.key).toBe('raid-overview');
  });

  it('never resolves a role: gm entry for player or table', () => {
    const index = buildGrimoireIndex(
      modulesFrom([
        makeEntry({
          key: 'raid-overview',
          appliesTo: [{ screen: 'raid' }],
        }),
        makeEntry({
          key: 'raid-gm-secret',
          appliesTo: [{ screen: 'raid', role: 'gm' }],
          priority: 10,
        }),
      ])
    );

    expect(resolveEntry(index, { screen: 'raid', role: ROLE.Gm })?.key).toBe('raid-gm-secret');
    expect(resolveEntry(index, { screen: 'raid', role: ROLE.Player })?.key).toBe('raid-overview');
    expect(resolveEntry(index, { screen: 'raid', role: ROLE.Table })?.key).toBe('raid-overview');
  });

  it('breaks ties by specificity, then priority, then key alphabetically', () => {
    const index = buildGrimoireIndex(
      modulesFrom([
        makeEntry({
          key: 'b-entry',
          appliesTo: [{ screen: 'raid', state: { plan: 'ambush' } }],
          priority: 1,
        }),
        makeEntry({
          key: 'a-entry',
          appliesTo: [{ screen: 'raid', state: { plan: 'ambush' } }],
          priority: 1,
        }),
        makeEntry({
          key: 'c-high-priority',
          appliesTo: [{ screen: 'raid', state: { plan: 'ambush' } }],
          priority: 5,
        }),
        makeEntry({
          key: 'd-more-specific',
          appliesTo: [
            { screen: 'raid', step: 'raiding.choose_plan', state: { plan: 'ambush' } },
          ],
          priority: 0,
        }),
      ])
    );

    expect(
      resolveEntry(index, {
        screen: 'raid',
        step: 'raiding.choose_plan',
        role: ROLE.Player,
        state: { plan: 'ambush' },
      })?.key
    ).toBe('d-more-specific');

    expect(
      resolveEntry(index, {
        screen: 'raid',
        role: ROLE.Player,
        state: { plan: 'ambush' },
      })?.key
    ).toBe('c-high-priority');

    const tiedOnly = buildGrimoireIndex(
      modulesFrom([
        makeEntry({
          key: 'z-entry',
          appliesTo: [{ screen: 'raid' }],
          priority: 2,
        }),
        makeEntry({
          key: 'a-entry',
          appliesTo: [{ screen: 'raid' }],
          priority: 2,
        }),
      ])
    );
    expect(resolveEntry(tiedOnly, { screen: 'raid', role: ROLE.Player })?.key).toBe('a-entry');
  });
});

describe('G1.6 renderLines', () => {
  it('substitutes placeholders, drops lines with missing values, falls back table->player, and never leaks GM lines', () => {
    const entry = makeEntry({
      key: 'duty-trap',
      now: {
        gm: ['GM only: pool {pool}d, tier {tier}.'],
        player: ['Roll {pool}d: the trap is tier {tier}.', 'Always shown line.'],
      },
      values: ['pool', 'tier'],
    });

    expect(renderLines(entry, ROLE.Player, { pool: 2, tier: 2 })).toEqual([
      'Roll 2d: the trap is tier 2.',
      'Always shown line.',
    ]);

    expect(renderLines(entry, ROLE.Player, { tier: 2 })).toEqual(['Always shown line.']);

    expect(renderLines(entry, ROLE.Table, { pool: 2, tier: 2 })).toEqual([
      'Roll 2d: the trap is tier 2.',
      'Always shown line.',
    ]);

    const gmOnlyEntry = makeEntry({
      key: 'gm-only-lines',
      now: { gm: ['GM secret guidance.'] },
    });
    expect(renderLines(gmOnlyEntry, ROLE.Player, {})).toEqual([]);
    expect(renderLines(gmOnlyEntry, ROLE.Table, {})).toEqual([]);
    expect(renderLines(gmOnlyEntry, ROLE.Gm, {})).toEqual(['GM secret guidance.']);
  });
});

describe('G1.6 search', () => {
  it('ranks title matches above crumb/keywords and body, excludes GM-only for players, and matches Polish accents ("lup" -> "Łup")', () => {
    const enIndex = buildGrimoireIndex(
      modulesFrom([
        makeEntry({
          key: 'body-match',
          title: 'Something else',
          rule: {
            quote: 'Gain extra loot when you win.',
            source: { doc: 'Rules Reference 1.4', page: 3 },
          },
        }),
        makeEntry({
          key: 'keyword-match',
          title: 'Treasure haul',
          keywords: ['loot'],
        }),
        makeEntry({
          key: 'title-match',
          title: 'Loot dice',
        }),
        makeEntry({
          key: 'gm-only-loot',
          title: 'Loot GM notes',
          appliesTo: [{ screen: 'raid', role: 'gm' }],
        }),
      ])
    );

    const playerResults = search(enIndex, 'loot', ROLE.Player);
    expect(playerResults.map((e) => e.key)).toEqual([
      'title-match',
      'keyword-match',
      'body-match',
    ]);

    const gmResults = search(enIndex, 'loot', ROLE.Gm);
    expect(gmResults.map((e) => e.key)).toContain('gm-only-loot');

    const polishFixture = buildGrimoireIndex(
      modulesFrom([makeEntry({ key: 'loot-dice', title: 'Loot dice' })]),
      'pl',
      {
        '../content/pl/loot-dice.json': {
          default: makeEntry({
            key: 'loot-dice',
            title: 'Łup z najazdu',
            crumb: ['Najazdy', 'Łup'],
          }),
        },
      }
    );

    const polishMatches = search(polishFixture, 'lup', ROLE.Player);
    expect(polishMatches.map((e) => e.key)).toEqual(['loot-dice']);
    expect(polishMatches[0]?.untranslated).toBeUndefined();
  });
});
