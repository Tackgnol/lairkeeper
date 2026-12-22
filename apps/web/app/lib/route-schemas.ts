import {
  dungeonFeatureKindSchema,
  factionAlignmentSchema,
  raidKindSchema,
  rollModeSchema,
} from '@wo/contracts';
import { CALLING_KEYS } from '@wo/rules';
import { z } from 'zod';
import { DUNGEON_THEME_KEYS } from '@pages/CampaignsPage/CampaignsPage.schemas';
import { ALL_ACTION_KEYS, MAX_STARTING_ACTION_RATING } from './attributes';
import { FALLOUT_KIND, FALLOUT_SEVERITY } from './fallout';

/** Shared Zod schemas for React Router route action intents, reusing @wo/contracts & @wo/rules enums. */

export const emptyIntentSchema = z.object({});

export const clockIdIntentSchema = z.object({
  clockId: z.string().min(1),
});

export const invasionIdIntentSchema = z.object({
  invasionId: z.string().min(1),
});

export const falloutKindSchema = z.enum([FALLOUT_KIND.Calamity, FALLOUT_KIND.Blowback]);
export const falloutSeveritySchema = z.enum([
  FALLOUT_SEVERITY.Major,
  FALLOUT_SEVERITY.Minor,
  FALLOUT_SEVERITY.None,
]);
export const pocketableSeveritySchema = z.enum([FALLOUT_SEVERITY.Major, FALLOUT_SEVERITY.Minor]);

const attributeKeySchema = z.enum(['brains', 'muscles', 'guts']);

// Cycle actions
/** The step the GM was looking at, so a repeated click cannot finish the next one unseen. */
export const shownCycleStepSchema = z.object({
  cycleNumber: z.coerce.number().int().min(1),
  step: z.coerce.number().int().min(0).max(11),
});

// Character actions
export const setStressSchema = z.object({ delta: z.coerce.number().int().min(-6).max(6) });
export const toggleHeartSchema = z.object({ hearts: z.coerce.number().int().min(0).max(3) });
export const setShockSchema = z.object({
  attribute: z.union([z.literal(''), attributeKeySchema]),
});
export const toggleBloodiedSchema = z.object({ bloodied: z.string() });
export const markXpSchema = z.object({
  track: z.enum(['wicked', 'reckless']),
  value: z.coerce.number().int().min(0).max(8),
});
export const useSupplySchema = z.object({ index: z.coerce.number().int().min(0).max(8) });
export const rollActionSchema = z.object({
  actionKey: z.string().min(1),
  attributeKey: attributeKeySchema,
  spendHeart: z.string(),
  mode: rollModeSchema,
});

// Build wizard actions
const startingRatingsSchema = z.record(
  z.string().refine((key) => ALL_ACTION_KEYS.includes(key)),
  z.number().int().min(0).max(MAX_STARTING_ACTION_RATING)
);
export const createCharacterSchema = z.object({
  callingKey: z.enum(CALLING_KEYS),
  name: z.string().trim().min(1).max(60),
  race: z.string().trim().min(1).max(40),
  look: z.string().max(160).default(''),
  impulse: z.string().max(60).default(''),
  revelry: z.string().max(60).default(''),
  vileFriend: z.string().max(80).default(''),
  ratingsJson: z
    .string()
    .default('{}')
    .transform((raw, ctx): unknown => {
      try {
        return JSON.parse(raw);
      } catch {
        ctx.addIssue({ code: 'custom', message: 'Invalid JSON' });
        return z.NEVER;
      }
    })
    .pipe(startingRatingsSchema),
});

// Downtime actions
export const chooseDowntimeSchema = z.object({
  activity: z.string().min(1),
  detail: z.string().max(180).default(''),
  newClockName: z.string().max(120).optional(),
});

// Dungeon actions
export const setDungeonTierSchema = z.object({ tier: z.coerce.number().int().min(0).max(4) });
export const addDungeonRoomSchema = z.object({
  name: z.string().trim().min(1).max(60),
  tier: z.coerce.number().int().min(1).max(3),
  linkToRoomId: z.string().optional(),
});
export const addDungeonFeatureSchema = z.object({
  roomId: z.string().min(1),
  kind: dungeonFeatureKindSchema,
  tier: z.coerce.number().int().min(1).max(3),
  description: z.string().trim().min(1).max(160),
  dutyMemberId: z.string().optional(),
});
export const moveDungeonRoomSchema = z.object({
  roomId: z.string().min(1),
  x: z.coerce.number().int(),
  y: z.coerce.number().int(),
});
export const addRoomLinkSchema = z.object({
  fromRoomId: z.string().min(1),
  toRoomId: z.string().min(1),
});
export const removeRoomLinkSchema = z.object({ linkId: z.string().min(1) });

// Duty actions
export const rollDutySchema = z.object({ mode: rollModeSchema });

// Faction actions
export const addFactionSchema = z.object({
  name: z.string().trim().min(1).max(80),
  alignment: factionAlignmentSchema,
  tier: z.coerce.number().int().min(0).max(4),
  clockName: z.string().trim().min(1).max(120),
});

// Fallout actions
export const setFalloutReviewSchema = z.object({
  kind: falloutKindSchema,
  answersJson: z.string().optional(),
  reviewTier: z.coerce.number().int().min(1).max(3).optional(),
});
export const rollFalloutSchema = z.object({
  kind: falloutKindSchema,
  pool: z.coerce.number().int().min(1).max(3),
  mode: rollModeSchema,
});
export const recordFalloutOutcomeSchema = z.object({
  kind: falloutKindSchema,
  severity: falloutSeveritySchema,
});
export const pocketFalloutSchema = z.object({
  kind: falloutKindSchema,
  severity: pocketableSeveritySchema,
});
export const rollRandomTableSchema = z.object({ kind: falloutKindSchema });

// GM screen actions
export const markCompelSchema = z.object({
  characterId: z.string().min(1),
  kind: z.enum(['impulse', 'revelry']),
  marked: z.string(),
});
export const markReminderSchema = z.object({ key: z.string().min(1), marked: z.string() });
export const togglePocketSchema = z.object({ slotId: z.string().min(1), held: z.string() });
export const addGmClockSchema = z.object({
  name: z.string().trim().min(1).max(120),
  size: z.coerce.number().int().min(4).max(8),
});
export const saveGmNoteSchema = z.object({ content: z.string().max(4000) });

// Invasion actions
export const moveInvasionSchema = z.object({
  invasionId: z.string().min(1),
  toRoomId: z.string().min(1),
});
export const requestInvasionDutySchema = z.object({
  invasionId: z.string().min(1),
  featureId: z.string().min(1),
  roomId: z.string().min(1),
  memberId: z.string().min(1),
  pool: z.coerce.number().int().min(0).max(6),
});
export const gmRollInvasionDutySchema = z.object({
  invasionId: z.string().min(1),
  featureId: z.string().min(1),
  pool: z.coerce.number().int().min(0).max(6),
});
export const addAdventurerSlashSchema = z.object({
  invasionId: z.string().min(1),
  adventurerId: z.string().min(1),
  delta: z.coerce.number().int().min(-2).max(4),
});

// Raid actions
export const setRaidTargetSchema = z.object({ targetFactionId: z.string().min(1) });
export const setRaidKindSchema = z.object({ kind: raidKindSchema });
export const setRaidGoalSchema = z.object({ goal: z.string().min(1).max(200) });
export const setRaidPlanSchema = z.object({ planKey: z.string().min(1) });
export const setRaidGoodLootSchema = z.object({
  goodLootSources: z.coerce.number().int().min(0).max(4),
});
export const resolveRaidSchema = z.object({
  adventurersTakenOut: z.coerce.number().int().min(0).max(12),
  goodLootGrabbed: z.coerce.number().int().min(0).max(4),
  succeeded: z
    .string()
    .optional()
    .transform((value) => value === 'true'),
});
/** The part of a resolution the GM fills in; good loot comes from the plan. */
export const resolveRaidFormSchema = resolveRaidSchema
  .pick({ adventurersTakenOut: true })
  .extend({ succeeded: z.boolean() });
export const castRaidVoteSchema = z.object({
  targetFactionId: z.string().optional(),
  planKey: z.string().optional(),
});

// Setup actions
export const setCampaignNameSchema = z.object({ name: z.string().trim().min(1).max(80) });
export const setCampaignThemeSchema = z.object({ themeKey: z.enum(DUNGEON_THEME_KEYS) });
export const setMasterPlanStepSchema = z.object({
  stepId: z.string().min(1),
  text: z.string().max(240),
});
export const setCampaignSettingsSchema = z.object({
  playersVoteOnRaids: z.string(),
  startingActionDots: z.coerce.number().int().min(1).max(18),
});

export type CreateCharacterInput = z.infer<typeof createCharacterSchema>;
export type AddFactionInput = z.infer<typeof addFactionSchema>;
export type AddDungeonRoomInput = z.infer<typeof addDungeonRoomSchema>;
export type AddDungeonFeatureInput = z.infer<typeof addDungeonFeatureSchema>;
export type ResolveRaidInput = z.infer<typeof resolveRaidSchema>;
export type ResolveRaidFormInput = z.input<typeof resolveRaidFormSchema>;
export type ResolveRaidFormValues = z.output<typeof resolveRaidFormSchema>;
