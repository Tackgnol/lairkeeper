import { z } from 'zod';

export const ROLE = {
  Gm: 'gm',
  Player: 'player',
  Table: 'table',
} as const;

export const roleSchema = z.enum([ROLE.Gm, ROLE.Player, ROLE.Table]);
export type Role = z.infer<typeof roleSchema>;

export const eventVisibilitySchema = z.enum(['all', 'gm']);
export type EventVisibility = z.infer<typeof eventVisibilitySchema>;

export const ROLL_MODE = {
  App: 'app',
  Table: 'table',
} as const;

export const rollModeSchema = z.enum([ROLL_MODE.App, ROLL_MODE.Table]);
export type RollMode = z.infer<typeof rollModeSchema>;

export const rollPurposeSchema = z.enum([
  'action',
  'duty',
  'faction',
  'fallout',
  'imps',
  'pathing',
  'engagement',
  'loot',
]);
export type RollPurpose = z.infer<typeof rollPurposeSchema>;

export const rollRequestSchema = z.object({
  purpose: rollPurposeSchema,
  pool: z.number().int().min(0).max(12),
  mode: rollModeSchema,
});
export type RollRequest = z.infer<typeof rollRequestSchema>;

export const rollResultSchema = z.object({
  dice: z.array(z.number().int().min(1).max(6)).min(1),
  kept: z.number().int().min(1).max(6),
  keptIndex: z.number().int().min(0),
  twoSixes: z.boolean(),
});
export type RollResult = z.infer<typeof rollResultSchema>;

export const DUNGEON_FEATURE_KINDS = ['lock', 'trap', 'trick', 'creature'] as const;
export const dungeonFeatureKindSchema = z.enum(DUNGEON_FEATURE_KINDS);
export type DungeonFeatureKind = z.infer<typeof dungeonFeatureKindSchema>;

export const THEME_ROOM_DEFENSE_KINDS = ['creature', 'trap', 'trick'] as const;
export const themeRoomDefenseKindSchema = z.enum(THEME_ROOM_DEFENSE_KINDS);
export type ThemeRoomDefenseKind = z.infer<typeof themeRoomDefenseKindSchema>;

export const FACTION_ALIGNMENTS = ['light', 'neutral', 'dark'] as const;
export const factionAlignmentSchema = z.enum(FACTION_ALIGNMENTS);
export type FactionAlignment = z.infer<typeof factionAlignmentSchema>;

export const FACTION_TIERS = [0, 1, 2, 3, 4] as const;
export type FactionTier = (typeof FACTION_TIERS)[number];

export const DUTY_REQUEST_STATUS = {
  Pending: 'pending',
  Rolled: 'rolled',
  /** Closed without a roll, because the invasion ended or it duplicated another request. */
  Cancelled: 'cancelled',
} as const;
export const dutyRequestStatusSchema = z.enum([
  DUTY_REQUEST_STATUS.Pending,
  DUTY_REQUEST_STATUS.Rolled,
  DUTY_REQUEST_STATUS.Cancelled,
]);
export type DutyRequestStatus = z.infer<typeof dutyRequestStatusSchema>;

export const RAID_KIND = {
  Ordinary: 'ordinary',
  Setup: 'setup',
  Pillage: 'pillage',
} as const;
export const RAID_KINDS = [RAID_KIND.Ordinary, RAID_KIND.Setup, RAID_KIND.Pillage] as const;
export const raidKindSchema = z.enum(RAID_KINDS);
export type RaidKind = z.infer<typeof raidKindSchema>;

export const DUNGEON_THEME_KEYS = [
  'stronghold',
  'enclave',
  'forge',
  'hideout',
  'temple',
] as const;
export const dungeonThemeKeySchema = z.enum(DUNGEON_THEME_KEYS);
export type DungeonThemeKey = z.infer<typeof dungeonThemeKeySchema>;

export const FALLOUT_KIND = {
  Calamity: 'calamity',
  Blowback: 'blowback',
} as const;
export const FALLOUT_KINDS = [FALLOUT_KIND.Calamity, FALLOUT_KIND.Blowback] as const;
export const falloutKindSchema = z.enum(FALLOUT_KINDS);
export type FalloutKind = z.infer<typeof falloutKindSchema>;

export const FALLOUT_SEVERITY = {
  Major: 'major',
  Minor: 'minor',
  None: 'none',
} as const;
export const FALLOUT_SEVERITIES = [
  FALLOUT_SEVERITY.Major,
  FALLOUT_SEVERITY.Minor,
  FALLOUT_SEVERITY.None,
] as const;
export const falloutSeveritySchema = z.enum(FALLOUT_SEVERITIES);
export type FalloutSeverity = z.infer<typeof falloutSeveritySchema>;

/** Dice for a fallout roll, best review first. */
export const FALLOUT_TIERS = [3, 2, 1] as const;
export const falloutTierSchema = z.literal(FALLOUT_TIERS);
export type FalloutTier = z.infer<typeof falloutTierSchema>;

export const CALAMITY_QUESTION_KEYS = [
  'atmosphere',
  'growth',
  'hierarchy',
  'loot_and_revelry',
  'worthy_masters',
] as const;
export const calamityQuestionKeySchema = z.enum(CALAMITY_QUESTION_KEYS);
export type CalamityQuestionKey = z.infer<typeof calamityQuestionKeySchema>;

/** Why the game rules refused a request; each code has an `errors.*` translation. */
export const REFUSAL_CODES = [
  'raidNeedsTarget',
  'raidVoteEmpty',
  'raidVoteLocked',
  'raidVotingOff',
  'pillageNeedsSetup',
  'pillageNeedsHigherTier',
  'tooManyActionDots',
  'cycleAlreadyBegun',
  'cycleStepStale',
  'raidAlreadySetOut',
  'invasionUnderway',
  'invasionOver',
  'dungeonHasNoRooms',
  'roomNotConnected',
  'defenseHasNoOwner',
  'falloutNothingToPocket',
  'falloutPocketsFull',
  'characterAlreadyActive',
  'characterOutOfPlay',
] as const;
export type RefusalCode = (typeof REFUSAL_CODES)[number];

export const realtimeMessageSchema = z.object({
  seq: z.number().int().nonnegative(),
  type: z.string().min(1),
  visibility: eventVisibilitySchema,
});
export type RealtimeMessage = z.infer<typeof realtimeMessageSchema>;
