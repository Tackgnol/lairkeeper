import {
  calamityQuestionKeySchema,
  dungeonFeatureKindSchema,
  dungeonThemeKeySchema,
  factionAlignmentSchema,
  falloutKindSchema,
  falloutSeveritySchema,
  falloutTierSchema,
  raidKindSchema,
  rollModeSchema,
} from '@wo/contracts';
import { CALLING_KEYS } from '@wo/rules';
import { z } from 'zod';
import { ALL_ACTION_KEYS, MAX_STARTING_ACTION_RATING } from './attributes';

/** Shared Zod schemas for React Router route action intents, reusing @wo/contracts & @wo/rules enums. */

export const emptyIntentSchema = z.object({});

export const clockIdIntentSchema = z.object({
  clockId: z.string().min(1),
});

export const invasionIdIntentSchema = z.object({
  invasionId: z.string().min(1),
});


const attributeKeySchema = z.enum(['brains', 'muscles', 'guts']);

// Cycle actions
/** The step the GM was looking at, so a repeated click cannot finish the next one unseen. */
export const shownCycleStepSchema = z.object({
  cycleNumber: z.coerce.number().int().min(1),
  step: z.coerce.number().int().min(0).max(11),
});

// Character actions
/** Every edit names the character it was made on, so a stale screen never changes another one. */
export const characterIdIntentSchema = z.object({ characterId: z.string().min(1) });
export const setStressSchema = characterIdIntentSchema.extend({ delta: z.coerce.number().int().min(-6).max(6) });
export const toggleHeartSchema = characterIdIntentSchema.extend({ hearts: z.coerce.number().int().min(0).max(3) });
export const setShockSchema = characterIdIntentSchema.extend({
  attribute: z.union([z.literal(''), attributeKeySchema]),
});
export const toggleBloodiedSchema = characterIdIntentSchema.extend({ bloodied: z.string() });
export const markXpSchema = characterIdIntentSchema.extend({
  track: z.enum(['wicked', 'reckless']),
  value: z.coerce.number().int().min(0).max(8),
});
export const useSupplySchema = characterIdIntentSchema.extend({ index: z.coerce.number().int().min(0).max(8) });
export const rollActionSchema = characterIdIntentSchema.extend({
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
export const chooseDowntimeSchema = characterIdIntentSchema.extend({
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
export const answerCalamitySchema = z.object({
  questionKey: calamityQuestionKeySchema,
  isNo: z.enum(['true', 'false']),
});
export const reviewBlowbackSchema = z.object({
  reviewTier: z.coerce.number().pipe(falloutTierSchema),
});
export const rollFalloutSchema = z.object({
  kind: falloutKindSchema,
  mode: rollModeSchema,
});
export const recordFalloutOutcomeSchema = z.object({
  kind: falloutKindSchema,
  severity: falloutSeveritySchema,
});
export const falloutKindIntentSchema = z.object({ kind: falloutKindSchema });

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
export const invasionDutySchema = z.object({
  invasionId: z.string().min(1),
  featureId: z.string().min(1),
});
export const gmRollDutySchema = invasionDutySchema.extend({
  requestId: z.string().min(1).optional(),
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
export const setCampaignThemeSchema = z.object({ themeKey: dungeonThemeKeySchema });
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
