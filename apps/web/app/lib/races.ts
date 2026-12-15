// RULES-GAP R3: Races are flavour only, drawn from the CC0 art set plus custom entry.
export const RACE_KEYS = [
  'bugbear',
  'demon',
  'goblin',
  'imp',
  'kobold',
  'orc',
  'slissik',
  'custom',
] as const;

export type RaceKey = (typeof RACE_KEYS)[number];

export const CUSTOM_RACE_KEY: RaceKey = 'custom';
export const DEFAULT_RACE_KEY: RaceKey = 'goblin';

/** Resolve the stored character race display string from a typed RaceKey and optional custom input. */
export function resolveRaceName(
  raceKey: RaceKey,
  customRace: string,
  translateRace: (key: RaceKey) => string,
  defaultCustomRace: string
): string {
  if (raceKey === CUSTOM_RACE_KEY) {
    return customRace.trim() || defaultCustomRace;
  }
  return translateRace(raceKey);
}
