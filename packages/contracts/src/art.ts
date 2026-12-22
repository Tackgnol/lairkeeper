import { z } from 'zod';
import { ART_FILES, type ArtFile } from '#art-manifest.generated';
import type { DungeonFeatureKind } from '#core';

export { ART_FILES, type ArtFile };

export const artFileSchema = z.enum(ART_FILES);

export const DEFAULT_PORTRAIT: ArtFile = 'pc-grizzik.png';
export const DEFAULT_RACE_TOKEN: ArtFile = 'tok-race-goblin.png';
export const DEFAULT_ROOM_GLYPH: ArtFile = 'tok-room-guard.png';

/** The implicit room every dungeon tier increase adds. */
export const CREATURE_LAIR = {
  roomKey: 'creature_lair',
  name: 'Creature Lair',
  kind: 'Creature lair',
  effect: 'Attracts a new dungeon-tier creature during recovery if empty.',
  glyphFile: 'tok-room-clair.png',
} as const satisfies { glyphFile: ArtFile; [field: string]: string };

// RULES-GAP R9: Hunter uses the bugbear portrait from the CC0 art set.
export const CALLING_PORTRAITS = {
  brute: 'pc-brute.png',
  conniver: 'pc-conniver.png',
  crafter: 'pc-grizzik.png',
  hunter: 'pc-hunter.png',
  marauder: 'pc-skarra.png',
  shadow: 'pc-shadow.png',
  shaman: 'pc-shaman.png',
  warlock: 'pc-vex.png',
  zealot: 'pc-mallus.png',
  braineater: 'pc-braineater.png',
  doomseeker: 'pc-doomseeker.png',
  facestealer: 'pc-facestealer.png',
  goldmonger: 'pc-goldmonger.png',
} as const satisfies Record<string, ArtFile>;

export const RACE_TOKENS = {
  demon: 'tok-race-demon.png',
  goblin: 'tok-race-goblin.png',
  kobold: 'tok-race-kobold.png',
  orc: 'tok-race-orc.png',
} as const satisfies Record<string, ArtFile>;

export const FEATURE_TOKENS = {
  lock: 'tok-lock-2.png',
  trap: 'tok-trap-2.png',
  trick: 'tok-trick-1.png',
  creature: 'tok-creature-2.png',
} as const satisfies Record<DungeonFeatureKind, ArtFile>;

export const THEME_TOKENS = {
  enclave: ['th-enclave-1.png', 'th-enclave-2.png', 'tok-room-sanctum.png'],
  forge: ['th-forge-1.png', 'th-forge-2.png', 'tok-anvil.png'],
  hideout: ['th-hideout-1.png', 'th-hideout-2.png', 'th-hideout-3.png'],
  stronghold: ['tok-room-barracks.png', 'tok-room-pit.png', 'tok-room-war.png'],
  temple: ['th-temple-1.png', 'th-temple-2.png', 'th-temple-3.png'],
} as const satisfies Record<string, readonly ArtFile[]>;

export const DIE_FACE_FILES: readonly ArtFile[] = [
  'die-1.png',
  'die-2.png',
  'die-3.png',
  'die-4.png',
  'die-5.png',
  'die-6.png',
];

/** Resolve a manifest-verified portrait ArtFile for a calling key. */
export function callingPortraitFor(callingKey: string): ArtFile {
  return (CALLING_PORTRAITS as Record<string, ArtFile | undefined>)[callingKey] ?? DEFAULT_PORTRAIT;
}

/** Resolve a manifest-verified race token ArtFile for a race label. */
export function raceTokenFor(race: string): ArtFile {
  return (
    (RACE_TOKENS as Record<string, ArtFile | undefined>)[race.trim().toLowerCase()] ??
    DEFAULT_RACE_TOKEN
  );
}

/** Resolve a manifest-verified dungeon feature token ArtFile by feature kind. */
export function featureTokenFor(kind: DungeonFeatureKind): ArtFile {
  return FEATURE_TOKENS[kind];
}

/** Resolve manifest-verified preview token ArtFiles for a dungeon theme key. */
export function themeTokensFor(themeKey: string): readonly ArtFile[] {
  return (
    (THEME_TOKENS as Record<string, readonly ArtFile[] | undefined>)[themeKey] ?? [
      DEFAULT_ROOM_GLYPH,
    ]
  );
}

/** Resolve the manifest-verified die face ArtFile for a value clamped to 1..6. */
export function dieFaceFile(value: number): ArtFile {
  const index = Math.min(6, Math.max(1, Math.round(value))) - 1;
  return DIE_FACE_FILES[index] ?? 'die-1.png';
}
