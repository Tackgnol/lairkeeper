/** Shared fallout domain constants used by Fallout and GM screens. */

export const FALLOUT_KIND = {
  Calamity: 'calamity',
  Blowback: 'blowback',
} as const;
export type FalloutKind = (typeof FALLOUT_KIND)[keyof typeof FALLOUT_KIND];

export const FALLOUT_SEVERITY = {
  Major: 'major',
  Minor: 'minor',
  None: 'none',
} as const;
export type FalloutSeverity = (typeof FALLOUT_SEVERITY)[keyof typeof FALLOUT_SEVERITY];

export const FALLOUT_SEVERITIES: readonly FalloutSeverity[] = [
  FALLOUT_SEVERITY.Major,
  FALLOUT_SEVERITY.Minor,
  FALLOUT_SEVERITY.None,
];

export const BLOWBACK_TIERS = [3, 2, 1] as const;
export type FalloutTier = (typeof BLOWBACK_TIERS)[number];
export const DEFAULT_BLOWBACK_TIER: FalloutTier = 2;

export const BLOWBACK_PHASE_START_STEP = 9;

export const CALAMITY_QUESTION_KEYS = [
  'atmosphere',
  'growth',
  'hierarchy',
  'loot_and_revelry',
  'worthy_masters',
] as const;
export type CalamityQuestionKey = (typeof CALAMITY_QUESTION_KEYS)[number];

export const RANDOM_TABLE_SLOTS = [1, 2, 3, 4, 5, 6] as const;
