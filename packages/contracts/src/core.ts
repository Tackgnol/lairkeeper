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
} as const;
export const dutyRequestStatusSchema = z.enum([
  DUTY_REQUEST_STATUS.Pending,
  DUTY_REQUEST_STATUS.Rolled,
]);
export type DutyRequestStatus = z.infer<typeof dutyRequestStatusSchema>;

export const CYCLE_STEP_KEYS = [
  'lurking.recovery',
  'lurking.count_loot',
  'lurking.downtime',
  'calamity.review_dungeon',
  'calamity.roll_grumbling',
  'calamity.resolve_calamity',
  'raiding.goal_target',
  'raiding.choose_plan',
  'raiding.run_raid',
  'blowback.review_plan',
  'blowback.roll_blowback',
  'blowback.resolve_blowback',
] as const;

export const cycleStepKeySchema = z.enum(CYCLE_STEP_KEYS);
export type CycleStepKey = z.infer<typeof cycleStepKeySchema>;

/** Map a 0..11 campaign cycle step index to its canonical CycleStepKey. */
export function cycleStepKeyAt(stepIndex: number): CycleStepKey {
  return CYCLE_STEP_KEYS[stepIndex] ?? CYCLE_STEP_KEYS[0];
}

export const realtimeMessageSchema = z.object({
  seq: z.number().int().nonnegative(),
  type: z.string().min(1),
  visibility: eventVisibilitySchema,
});
export type RealtimeMessage = z.infer<typeof realtimeMessageSchema>;
