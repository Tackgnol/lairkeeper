import { describe, expect, it } from 'vitest';
import {
  CALLING_KEYS,
  GOLDMONGER_SIZE_STEPS,
  defaultCallingState,
  parseCallingState,
} from '#callings';

describe('WO-025 calling subsystems', () => {
  it('provides a valid default state for every one of the 13 callings', () => {
    expect(CALLING_KEYS).toHaveLength(13);
    expect(GOLDMONGER_SIZE_STEPS).toEqual(['tier 0', 'tier 1', 'tier 2', 'tier 3']);

    for (const key of CALLING_KEYS) {
      const state = defaultCallingState(key);
      expect(parseCallingState(state)).toEqual(state);
    }
  });

  it('validates the four demo characters calling states', () => {
    const grizzik = parseCallingState({
      calling: 'crafter',
      prototypeClockName: 'Boomstick',
      prototypeClockFilled: 3,
      prototypeClockSize: 8,
    });
    expect(grizzik.calling).toBe('crafter');

    const skarra = parseCallingState({ calling: 'marauder', companionUpgrades: [] });
    expect(skarra.calling).toBe('marauder');

    const mallus = parseCallingState({
      calling: 'zealot',
      deityKey: 'talazar',
      domains: ['Fire', 'Wrath'],
      defilerClockFilled: 1,
    });
    expect(mallus.calling).toBe('zealot');

    const vex = parseCallingState({
      calling: 'warlock',
      magicPaths: ['necromancy'],
      reapedSoul: true,
      familiarName: 'Skitter',
      familiarActions: ['scan'],
    });
    expect(vex.calling).toBe('warlock');
  });

  it('rejects invalid calling state', () => {
    expect(() => parseCallingState({ calling: 'unknown' })).toThrow();
  });
});
