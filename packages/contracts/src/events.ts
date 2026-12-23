import { z } from 'zod';
import {
  adventurerIdSchema,
  characterIdSchema,
  clockIdSchema,
  dutyRequestIdSchema,
  factionIdSchema,
  featureIdSchema,
  invasionIdSchema,
  memberIdSchema,
  raidIdSchema,
  roomIdSchema,
} from '#ids';
import {
  dungeonFeatureKindSchema,
  dungeonThemeKeySchema,
  eventVisibilitySchema,
  raidKindSchema,
  rollPurposeSchema,
  rollResultSchema,
  falloutKindSchema,
  falloutSeveritySchema,
} from '#core';

export const campaignCreatedPayloadSchema = z.object({
  name: z.string().min(1),
  themeKey: dungeonThemeKeySchema,
  joinCode: z.string().min(1),
});

export const campaignThemeChangedPayloadSchema = z.object({
  themeKey: dungeonThemeKeySchema,
});

export const memberJoinedPayloadSchema = z.object({
  memberId: memberIdSchema,
  displayName: z.string().min(1),
  role: z.enum(['gm', 'player']),
});

export const memberLeftPayloadSchema = z.object({
  memberId: memberIdSchema,
});

export const characterCreatedPayloadSchema = z.object({
  characterId: characterIdSchema,
  memberId: memberIdSchema,
  name: z.string().min(1),
  callingKey: z.string().min(1),
});

export const characterActiveChangedPayloadSchema = z.object({
  characterId: characterIdSchema,
  active: z.boolean(),
});

export const cycleStepAdvancedPayloadSchema = z.object({
  cycleNumber: z.number().int().min(1),
  step: z.number().int().min(0).max(11),
  recoverySummary: z.array(z.string()).optional(),
  attractedToRoomId: roomIdSchema.optional(),
});

export const cycleStepRevertedPayloadSchema = z.object({
  cycleNumber: z.number().int().min(1),
  step: z.number().int().min(0).max(11),
});

export const rollMadePayloadSchema = z.object({
  actorName: z.string().min(1),
  purpose: rollPurposeSchema,
  label: z.string().min(1),
  pool: z.number().int().min(0).max(12),
  mode: z.enum(['app', 'table']),
  result: rollResultSchema.nullable(),
});

export const characterStressChangedPayloadSchema = z.object({
  characterId: characterIdSchema,
  stress: z.number().int().min(0).max(6),
  feral: z.boolean(),
});

export const characterSupplyChangedPayloadSchema = z.object({
  characterId: characterIdSchema,
  slotIndex: z.number().int().min(0),
  used: z.boolean(),
});

export const characterDowntimeChangedPayloadSchema = z.object({
  characterId: characterIdSchema,
  activity: z.string().min(1).nullable(),
});

export const characterHeartSpentPayloadSchema = z.object({
  characterId: characterIdSchema,
  hearts: z.number().int().min(0).max(3),
});

export const characterShockChangedPayloadSchema = z.object({
  characterId: characterIdSchema,
  shockedAttribute: z.enum(['brains', 'muscles', 'guts']).nullable(),
  bloodied: z.boolean(),
});

export const characterXpMarkedPayloadSchema = z.object({
  characterId: characterIdSchema,
  track: z.enum(['wicked', 'reckless', 'guardian']),
  value: z.number().int().min(0).max(8),
});

export const clockCreatedPayloadSchema = z.object({
  clockId: clockIdSchema,
  name: z.string().min(1),
  size: z.number().int().min(2).max(12),
  gmOnly: z.boolean(),
});

export const clockTickedPayloadSchema = z.object({
  clockId: clockIdSchema,
  filled: z.number().int().min(0).max(12),
  delta: z.number().int(),
});

export const clockClearedPayloadSchema = z.object({
  clockId: clockIdSchema,
});

export const dungeonRoomBuiltPayloadSchema = z.object({
  roomId: roomIdSchema,
  roomKey: z.string().min(1),
  name: z.string().min(1),
});

export const dungeonFeatureAddedPayloadSchema = z.object({
  featureId: featureIdSchema,
  roomId: roomIdSchema,
  kind: dungeonFeatureKindSchema,
  tier: z.number().int().min(1).max(4),
  description: z.string().min(1),
});

export const dungeonRoomMovedPayloadSchema = z.object({
  roomId: roomIdSchema,
  x: z.number().int(),
  y: z.number().int(),
});

export const dungeonLinkAddedPayloadSchema = z.object({
  fromRoomId: roomIdSchema,
  toRoomId: roomIdSchema,
});

export const dungeonLinkRemovedPayloadSchema = z.object({
  linkId: z.string().min(1),
});

export const dungeonTierChangedPayloadSchema = z.object({
  tier: z.number().int().min(0).max(4),
});

export const raidPlannedPayloadSchema = z.object({
  raidId: raidIdSchema,
  kind: raidKindSchema,
  targetFactionId: factionIdSchema.nullable(),
  goal: z.string().min(1),
  planKey: z.string().min(1),
  goodLootSources: z.number().int().min(0).max(4),
});

export const raidVoteCastPayloadSchema = z.object({
  raidId: raidIdSchema,
  memberId: memberIdSchema,
  targetFactionId: factionIdSchema.nullable(),
  planKey: z.string().min(1).nullable(),
  locked: z.boolean(),
});

export const raidResolvedPayloadSchema = z.object({
  raidId: raidIdSchema,
  lootDice: z.number().int().min(0),
  adventurersTakenOut: z.number().int().min(0),
  goodLootGrabbed: z.number().int().min(0),
  kind: raidKindSchema,
  succeeded: z.boolean(),
});

export const falloutReviewedPayloadSchema = z.object({
  kind: falloutKindSchema,
  pool: z.number().int().min(1).max(3),
  answers: z.record(z.string(), z.boolean()).optional(),
  reviewTier: z.number().int().min(1).max(3).optional(),
});

export const falloutRecordedPayloadSchema = z.object({
  kind: falloutKindSchema,
  severity: falloutSeveritySchema,
  note: z.string(),
});

export const falloutPocketedPayloadSchema = z.object({
  kind: falloutKindSchema,
  severity: falloutSeveritySchema.exclude(['none']),
  slotIndex: z.number().int().min(0).max(3),
  pocketed: z.boolean(),
});

export const invasionStartedPayloadSchema = z.object({
  invasionId: invasionIdSchema,
  name: z.string().min(1),
  entryRoomId: roomIdSchema,
});

export const invasionMovedPayloadSchema = z.object({
  invasionId: invasionIdSchema,
  toRoomId: roomIdSchema,
  pathingResult: rollResultSchema.nullable(),
});

export const invasionDutyRequestedPayloadSchema = z.object({
  invasionId: invasionIdSchema,
  requestId: dutyRequestIdSchema,
  featureId: featureIdSchema,
  roomId: roomIdSchema,
  memberId: memberIdSchema,
  pool: z.number().int().min(0).max(6),
});

export const invasionDutyRolledPayloadSchema = z.object({
  invasionId: invasionIdSchema,
  featureId: featureIdSchema,
  memberId: memberIdSchema.nullable(),
  pool: z.number().int().min(0).max(6),
  mode: z.enum(['app', 'table']),
  result: rollResultSchema.nullable(),
});

export const invasionSlashAddedPayloadSchema = z.object({
  invasionId: invasionIdSchema,
  adventurerId: adventurerIdSchema,
  slashes: z.number().int().min(0),
  takenOut: z.boolean(),
});

export const invasionEndedPayloadSchema = z.object({
  invasionId: invasionIdSchema,
  engagementResult: rollResultSchema.nullable(),
});

export const factionRolledPayloadSchema = z.object({
  factionId: factionIdSchema,
  result: rollResultSchema,
  ticksApplied: z.number().int().min(0).max(3),
});

export const factionTierChangedPayloadSchema = z.object({
  factionId: factionIdSchema,
  tier: z.number().int().min(0).max(4),
});

export const gmCompelMarkedPayloadSchema = z.object({
  characterId: characterIdSchema,
  kind: z.enum(['impulse', 'revelry']),
  marked: z.boolean(),
});

export const gmNoteChangedPayloadSchema = z.object({
  scope: z.string().min(1),
  content: z.string(),
});

export const campaignEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('campaign.created'), visibility: z.literal('all'), payload: campaignCreatedPayloadSchema }),
  z.object({ type: z.literal('campaign.theme_changed'), visibility: z.literal('all'), payload: campaignThemeChangedPayloadSchema }),
  z.object({ type: z.literal('member.joined'), visibility: z.literal('all'), payload: memberJoinedPayloadSchema }),
  z.object({ type: z.literal('member.left'), visibility: z.literal('all'), payload: memberLeftPayloadSchema }),
  z.object({ type: z.literal('character.created'), visibility: z.literal('all'), payload: characterCreatedPayloadSchema }),
  z.object({ type: z.literal('character.active_changed'), visibility: z.literal('all'), payload: characterActiveChangedPayloadSchema }),
  z.object({ type: z.literal('cycle.step_advanced'), visibility: z.literal('all'), payload: cycleStepAdvancedPayloadSchema }),
  z.object({ type: z.literal('cycle.step_reverted'), visibility: z.literal('all'), payload: cycleStepRevertedPayloadSchema }),
  z.object({ type: z.literal('roll.made'), visibility: eventVisibilitySchema, payload: rollMadePayloadSchema }),
  z.object({ type: z.literal('character.stress_changed'), visibility: z.literal('all'), payload: characterStressChangedPayloadSchema }),
  z.object({ type: z.literal('character.supply_changed'), visibility: z.literal('all'), payload: characterSupplyChangedPayloadSchema }),
  z.object({ type: z.literal('character.downtime_changed'), visibility: z.literal('all'), payload: characterDowntimeChangedPayloadSchema }),
  z.object({ type: z.literal('character.heart_spent'), visibility: z.literal('all'), payload: characterHeartSpentPayloadSchema }),
  z.object({ type: z.literal('character.shock_changed'), visibility: z.literal('all'), payload: characterShockChangedPayloadSchema }),
  z.object({ type: z.literal('character.xp_marked'), visibility: z.literal('all'), payload: characterXpMarkedPayloadSchema }),
  z.object({ type: z.literal('clock.created'), visibility: eventVisibilitySchema, payload: clockCreatedPayloadSchema }),
  z.object({ type: z.literal('clock.ticked'), visibility: eventVisibilitySchema, payload: clockTickedPayloadSchema }),
  z.object({ type: z.literal('clock.cleared'), visibility: eventVisibilitySchema, payload: clockClearedPayloadSchema }),
  z.object({ type: z.literal('dungeon.room_built'), visibility: z.literal('all'), payload: dungeonRoomBuiltPayloadSchema }),
  z.object({ type: z.literal('dungeon.room_moved'), visibility: z.literal('all'), payload: dungeonRoomMovedPayloadSchema }),
  z.object({ type: z.literal('dungeon.link_added'), visibility: z.literal('all'), payload: dungeonLinkAddedPayloadSchema }),
  z.object({ type: z.literal('dungeon.link_removed'), visibility: z.literal('all'), payload: dungeonLinkRemovedPayloadSchema }),
  z.object({ type: z.literal('dungeon.feature_added'), visibility: z.literal('all'), payload: dungeonFeatureAddedPayloadSchema }),
  z.object({ type: z.literal('dungeon.tier_changed'), visibility: z.literal('all'), payload: dungeonTierChangedPayloadSchema }),
  z.object({ type: z.literal('raid.planned'), visibility: z.literal('all'), payload: raidPlannedPayloadSchema }),
  z.object({ type: z.literal('raid.vote_cast'), visibility: z.literal('all'), payload: raidVoteCastPayloadSchema }),
  z.object({ type: z.literal('raid.resolved'), visibility: z.literal('all'), payload: raidResolvedPayloadSchema }),
  z.object({ type: z.literal('fallout.reviewed'), visibility: z.literal('all'), payload: falloutReviewedPayloadSchema }),
  z.object({ type: z.literal('fallout.recorded'), visibility: eventVisibilitySchema, payload: falloutRecordedPayloadSchema }),
  z.object({ type: z.literal('fallout.pocketed'), visibility: z.literal('gm'), payload: falloutPocketedPayloadSchema }),
  z.object({ type: z.literal('invasion.started'), visibility: z.literal('all'), payload: invasionStartedPayloadSchema }),
  z.object({ type: z.literal('invasion.moved'), visibility: z.literal('all'), payload: invasionMovedPayloadSchema }),
  z.object({ type: z.literal('invasion.duty_requested'), visibility: z.literal('all'), payload: invasionDutyRequestedPayloadSchema }),
  z.object({ type: z.literal('invasion.duty_rolled'), visibility: z.literal('all'), payload: invasionDutyRolledPayloadSchema }),
  z.object({ type: z.literal('invasion.slash_added'), visibility: z.literal('all'), payload: invasionSlashAddedPayloadSchema }),
  z.object({ type: z.literal('invasion.ended'), visibility: z.literal('all'), payload: invasionEndedPayloadSchema }),
  z.object({ type: z.literal('faction.rolled'), visibility: z.literal('all'), payload: factionRolledPayloadSchema }),
  z.object({ type: z.literal('faction.tier_changed'), visibility: z.literal('all'), payload: factionTierChangedPayloadSchema }),
  z.object({ type: z.literal('gm.compel_marked'), visibility: z.literal('gm'), payload: gmCompelMarkedPayloadSchema }),
  z.object({ type: z.literal('gm.note_changed'), visibility: z.literal('gm'), payload: gmNoteChangedPayloadSchema }),
]);

export type CampaignEvent = z.infer<typeof campaignEventSchema>;
export type CampaignEventType = CampaignEvent['type'];
