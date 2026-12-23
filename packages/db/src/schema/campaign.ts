import type {
  DungeonFeatureKind,
  DutyRequestStatus,
  FactionAlignment,
  FalloutKind,
  FalloutSeverity,
  RaidKind,
} from '@wo/contracts';
import type { CallingState } from '@wo/rules';
import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const campaigns = pgTable('campaigns', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  themeKey: text('theme_key').notNull().default('stronghold'),
  dungeonTier: integer('dungeon_tier').notNull().default(0),
  hoardGold: integer('hoard_gold').notNull().default(0),
  cycleNumber: integer('cycle_number').notNull().default(1),
  currentCycleStep: integer('current_cycle_step').notNull().default(0),
  sessionNumber: integer('session_number').notNull().default(1),
  joinCode: text('join_code').notNull().unique(),
  seq: bigint('seq', { mode: 'number' }).notNull().default(0),
  playersVoteOnRaids: boolean('players_vote_on_raids').notNull().default(false),
  startingActionDots: integer('starting_action_dots').notNull().default(7),
  lastRecoverySummary: jsonb('last_recovery_summary').$type<string[]>().notNull().default([]),
  impsDowntimeDetail: text('imps_downtime_detail').notNull().default(''),
  impsTrait: text('imps_trait').notNull().default('Surly'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const members = pgTable(
  'members',
  {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    authUserId: text('auth_user_id').notNull(),
    role: text('role').$type<'gm' | 'player'>().notNull(),
    displayName: text('display_name').notNull(),
    colour: text('colour').notNull().default('#7E1A14'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('members_campaign_idx').on(t.campaignId),
    index('members_auth_user_idx').on(t.authUserId),
    uniqueIndex('members_campaign_user_uidx').on(t.campaignId, t.authUserId),
  ]
);

export const characters = pgTable(
  'characters',
  {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    memberId: text('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    callingKey: text('calling_key').notNull(),
    race: text('race').notNull(),
    name: text('name').notNull(),
    look: text('look').notNull().default(''),
    impulse: text('impulse').notNull().default(''),
    revelry: text('revelry').notNull().default(''),
    vileFriend: text('vile_friend').notNull().default(''),
    stress: integer('stress').notNull().default(0),
    feral: boolean('feral').notNull().default(false),
    hearts: integer('hearts').notNull().default(2),
    gold: integer('gold').notNull().default(0),
    wickedXp: integer('wicked_xp').notNull().default(0),
    recklessXp: integer('reckless_xp').notNull().default(0),
    shockedAttribute: text('shocked_attribute').$type<'brains' | 'muscles' | 'guts' | null>(),
    bloodied: boolean('bloodied').notNull().default(false),
    active: boolean('active').notNull().default(true),
    callingState: jsonb('calling_state').$type<CallingState>().notNull().default(sql`'{}'::jsonb`),
    actionRatings: jsonb('action_ratings').$type<Record<string, number>>().notNull().default({}),
    gear: jsonb('gear').$type<Array<{ name: string; tokenFile?: string }>>().notNull().default([]),
    supply: jsonb('supply')
      .$type<Array<{ label: string; used: boolean }>>()
      .notNull()
      .default([]),
    downtimeActivity: text('downtime_activity'),
    downtimeDetail: text('downtime_detail').notNull().default(''),
    downtimeDone: boolean('downtime_done').notNull().default(false),
    portraitFile: text('portrait_file').notNull().default('pc-grizzik.png'),
    raceTokenFile: text('race_token_file').notNull().default('tok-race-demon.png'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('characters_campaign_idx').on(t.campaignId),
    index('characters_member_idx').on(t.memberId),
    uniqueIndex('characters_active_member_uidx').on(t.memberId).where(sql`${t.active}`),
  ]
);

export const characterAbilities = pgTable(
  'character_abilities',
  {
    id: text('id').primaryKey(),
    characterId: text('character_id')
      .notNull()
      .references(() => characters.id, { onDelete: 'cascade' }),
    abilityKey: text('ability_key').notNull(),
    name: text('name').notNull(),
    effect: text('effect').notNull(),
    core: boolean('core').notNull().default(false),
    expended: boolean('expended').notNull().default(false),
  },
  (t) => [index('character_abilities_character_idx').on(t.characterId)]
);

export const dungeonRooms = pgTable(
  'dungeon_rooms',
  {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    roomKey: text('room_key').notNull(),
    name: text('name').notNull(),
    kind: text('kind').notNull(),
    effect: text('effect').notNull().default(''),
    level: integer('level').notNull().default(1),
    x: integer('x').notNull().default(0),
    y: integer('y').notNull().default(0),
    width: integer('width').notNull().default(120),
    height: integer('height').notNull().default(76),
    tilt: doublePrecision('tilt').notNull().default(0),
    tier: integer('tier').notNull().default(1),
    isBuilding: boolean('is_building').notNull().default(false),
    buildFilled: integer('build_filled').notNull().default(0),
    buildSize: integer('build_size').notNull().default(0),
    atmosphericTraits: jsonb('atmospheric_traits').$type<string[]>().notNull().default([]),
    glyphFile: text('glyph_file').notNull().default('tok-room-guard.png'),
    expendedOncePerCycle: boolean('expended_once_per_cycle').notNull().default(false),
  },
  (t) => [index('dungeon_rooms_campaign_idx').on(t.campaignId)]
);

export const roomLinks = pgTable(
  'room_links',
  {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    fromRoomId: text('from_room_id')
      .notNull()
      .references(() => dungeonRooms.id, { onDelete: 'cascade' }),
    toRoomId: text('to_room_id')
      .notNull()
      .references(() => dungeonRooms.id, { onDelete: 'cascade' }),
  },
  (t) => [
    index('room_links_campaign_idx').on(t.campaignId),
    index('room_links_from_idx').on(t.fromRoomId),
    index('room_links_to_idx').on(t.toRoomId),
  ]
);

export const dungeonFeatures = pgTable(
  'dungeon_features',
  {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    roomId: text('room_id')
      .notNull()
      .references(() => dungeonRooms.id, { onDelete: 'cascade' }),
    kind: text('kind').$type<DungeonFeatureKind>().notNull(),
    tier: integer('tier').notNull().default(1),
    description: text('description').notNull(),
    parts: jsonb('parts').$type<Record<string, string>>().notNull().default({}),
    dutyMemberId: text('duty_member_id').references(() => members.id, { onDelete: 'set null' }),
    timesUsedThisInvasion: integer('times_used_this_invasion').notNull().default(0),
    tokenFile: text('token_file').notNull().default('tok-trap-1.png'),
  },
  (t) => [
    index('dungeon_features_campaign_idx').on(t.campaignId),
    index('dungeon_features_room_idx').on(t.roomId),
    index('dungeon_features_duty_idx').on(t.dutyMemberId),
  ]
);

export const minionPacks = pgTable(
  'minion_packs',
  {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    ownerCharacterId: text('owner_character_id').references(() => characters.id, {
      onDelete: 'set null',
    }),
    roomId: text('room_id').references(() => dungeonRooms.id, { onDelete: 'set null' }),
    name: text('name').notNull(),
    kind: text('kind').$type<'pack' | 'pet' | 'spirit' | 'thrall' | 'warband'>().notNull(),
    count: integer('count').notNull().default(5),
    jobKey: text('job_key').notNull().default('marauders'),
    summary: text('summary').notNull().default(''),
    tokenFile: text('token_file').notNull().default('mtok-goblin.png'),
  },
  (t) => [
    index('minion_packs_campaign_idx').on(t.campaignId),
    index('minion_packs_owner_idx').on(t.ownerCharacterId),
    index('minion_packs_room_idx').on(t.roomId),
  ]
);

export const masterPlanSteps = pgTable(
  'master_plan_steps',
  {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    text: text('text').notNull().default(''),
    isFinalGoal: boolean('is_final_goal').notNull().default(false),
    completed: boolean('completed').notNull().default(false),
  },
  (t) => [index('master_plan_steps_campaign_idx').on(t.campaignId)]
);

export const factions = pgTable(
  'factions',
  {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    key: text('key').notNull(),
    name: text('name').notNull(),
    shortName: text('short_name').notNull(),
    alignment: text('alignment').$type<FactionAlignment>().notNull().default('neutral'),
    stance: text('stance').notNull().default(''),
    tier: integer('tier').notNull().default(1),
    mapX: doublePrecision('map_x').notNull().default(50),
    mapY: doublePrecision('map_y').notNull().default(50),
    gmNote: text('gm_note').notNull().default(''),
    lastRollDice: jsonb('last_roll_dice').$type<number[] | null>(),
    lastRollKeptIndex: integer('last_roll_kept_index'),
    lastRollTicks: integer('last_roll_ticks'),
  },
  (t) => [index('factions_campaign_idx').on(t.campaignId)]
);

export const clocks = pgTable(
  'clocks',
  {
    id: text('id').primaryKey(),
    campaignScopeId: text('campaign_scope_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    subtitle: text('subtitle').notNull().default(''),
    size: integer('size').notNull().default(6),
    filled: integer('filled').notNull().default(0),
    characterId: text('character_id').references(() => characters.id, { onDelete: 'cascade' }),
    factionId: text('faction_id').references(() => factions.id, { onDelete: 'cascade' }),
    campaignId: text('campaign_id').references(() => campaigns.id, { onDelete: 'cascade' }),
    gmOnly: boolean('gm_only').notNull().default(false),
    iconFile: text('icon_file'),
  },
  (t) => [
    index('clocks_scope_idx').on(t.campaignScopeId),
    index('clocks_character_idx').on(t.characterId),
    index('clocks_faction_idx').on(t.factionId),
    index('clocks_campaign_idx').on(t.campaignId),
    check(
      'clocks_exactly_one_owner_chk',
      sql`((CASE WHEN ${t.characterId} IS NOT NULL THEN 1 ELSE 0 END) + (CASE WHEN ${t.factionId} IS NOT NULL THEN 1 ELSE 0 END) + (CASE WHEN ${t.campaignId} IS NOT NULL THEN 1 ELSE 0 END)) = 1`
    ),
  ]
);

/** What a freshly opened raid holds before anyone edits it. */
export const RAID_DEFAULTS = {
  kind: 'ordinary',
  targetFactionId: null,
  goal: 'Acquire materials for a room',
  planKey: 'stealth',
  goodLootSources: 1,
} as const;

export const raids = pgTable(
  'raids',
  {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    cycleNumber: integer('cycle_number').notNull(),
    kind: text('kind').$type<RaidKind>().notNull().default(RAID_DEFAULTS.kind),
    targetFactionId: text('target_faction_id').references(() => factions.id, {
      onDelete: 'set null',
    }),
    goal: text('goal').notNull().default(RAID_DEFAULTS.goal),
    planKey: text('plan_key').notNull().default(RAID_DEFAULTS.planKey),
    goodLootSources: integer('good_loot_sources').notNull().default(RAID_DEFAULTS.goodLootSources),
    status: text('status').$type<'planning' | 'active' | 'resolved'>().notNull().default('planning'),
    lootDice: integer('loot_dice').notNull().default(0),
    adventurersTakenOut: integer('adventurers_taken_out').notNull().default(0),
    succeeded: boolean('succeeded').notNull().default(false),
    /** A successful pillage raises the dungeon tier later, once loot is counted. */
    tierRaisePending: boolean('tier_raise_pending').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('raids_campaign_idx').on(t.campaignId),
    index('raids_target_idx').on(t.targetFactionId),
  ]
);

export const raidVotes = pgTable(
  'raid_votes',
  {
    id: text('id').primaryKey(),
    raidId: text('raid_id')
      .notNull()
      .references(() => raids.id, { onDelete: 'cascade' }),
    memberId: text('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    targetFactionId: text('target_faction_id').references(() => factions.id, {
      onDelete: 'set null',
    }),
    planKey: text('plan_key'),
    locked: boolean('locked').notNull().default(false),
  },
  (t) => [
    index('raid_votes_raid_idx').on(t.raidId),
    uniqueIndex('raid_votes_raid_member_uidx').on(t.raidId, t.memberId),
  ]
);

export const falloutRecords = pgTable(
  'fallout_records',
  {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    cycleNumber: integer('cycle_number').notNull(),
    kind: text('kind').$type<FalloutKind>().notNull(),
    pool: integer('pool').notNull().default(2),
    reviewState: jsonb('review_state').$type<Record<string, unknown>>().notNull().default({}),
    lastRoll: jsonb('last_roll').$type<{
      dice: number[];
      kept: number;
      keptIndex: number;
      twoSixes: boolean;
    } | null>(),
    severity: text('severity').$type<FalloutSeverity | null>(),
    note: text('note').notNull().default(''),
    randomEntry: integer('random_entry'),
    pocketed: boolean('pocketed').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('fallout_records_cycle_kind_uidx').on(t.campaignId, t.cycleNumber, t.kind)]
);

export const pocketedFallouts = pgTable(
  'pocketed_fallouts',
  {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    kind: text('kind').$type<FalloutKind>().notNull(),
    severity: text('severity').$type<Exclude<FalloutSeverity, 'none'>>().notNull(),
    slotIndex: integer('slot_index').notNull(),
    held: boolean('held').notNull().default(false),
    note: text('note').notNull().default(''),
  },
  (t) => [
    index('pocketed_fallouts_campaign_idx').on(t.campaignId),
    uniqueIndex('pocketed_fallouts_slot_uidx').on(t.campaignId, t.kind, t.severity, t.slotIndex),
  ]
);

export const invasions = pgTable(
  'invasions',
  {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    subtitle: text('subtitle').notNull().default(''),
    active: boolean('active').notNull().default(true),
    currentRoomId: text('current_room_id').references(() => dungeonRooms.id, {
      onDelete: 'set null',
    }),
    visitedRoomIds: jsonb('visited_room_ids').$type<string[]>().notNull().default([]),
    majorInvasionIndex: integer('major_invasion_index'),
    engagementRoll: jsonb('engagement_roll').$type<{
      dice: number[];
      kept: number;
      keptIndex: number;
      twoSixes: boolean;
    } | null>(),
    log: jsonb('log')
      .$type<Array<{ id: string; text: string; dice?: number[]; kept?: number }>>()
      .notNull()
      .default([]),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('invasions_campaign_idx').on(t.campaignId)]
);

export const adventurers = pgTable(
  'adventurers',
  {
    id: text('id').primaryKey(),
    invasionId: text('invasion_id')
      .notNull()
      .references(() => invasions.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    classKey: text('class_key').notNull(),
    tier: integer('tier').notNull().default(1),
    slashes: integer('slashes').notNull().default(0),
    traitsNote: text('traits_note').notNull().default(''),
    gmNotes: text('gm_notes').notNull().default(''),
    figureFile: text('figure_file').notNull().default('adv-knight.png'),
    tokenFile: text('token_file').notNull().default('atok-knight.png'),
    positionOrder: integer('position_order').notNull().default(0),
  },
  (t) => [index('adventurers_invasion_idx').on(t.invasionId)]
);

export const dutyRequests = pgTable(
  'duty_requests',
  {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    invasionId: text('invasion_id')
      .notNull()
      .references(() => invasions.id, { onDelete: 'cascade' }),
    featureId: text('feature_id')
      .notNull()
      .references(() => dungeonFeatures.id, { onDelete: 'cascade' }),
    roomId: text('room_id')
      .notNull()
      .references(() => dungeonRooms.id, { onDelete: 'cascade' }),
    memberId: text('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    pool: integer('pool').notNull(),
    status: text('status').$type<DutyRequestStatus>().notNull().default('pending'),
    mode: text('mode').$type<'app' | 'table'>(),
    result: jsonb('result').$type<{
      dice: number[];
      kept: number;
      keptIndex: number;
      twoSixes: boolean;
    } | null>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('duty_requests_campaign_idx').on(t.campaignId),
    index('duty_requests_member_idx').on(t.memberId),
    index('duty_requests_invasion_idx').on(t.invasionId),
    uniqueIndex('duty_requests_waiting_uidx')
      .on(t.invasionId, t.featureId)
      .where(sql`${t.status} = 'pending'`),
  ]
);

export const campaignEvents = pgTable(
  'campaign_events',
  {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    seq: bigint('seq', { mode: 'number' }).notNull(),
    actorMemberId: text('actor_member_id').references(() => members.id, { onDelete: 'set null' }),
    type: text('type').notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    visibility: text('visibility').$type<'all' | 'gm'>().notNull().default('all'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('campaign_events_campaign_seq_uidx').on(t.campaignId, t.seq)]
);

export const gmNotes = pgTable(
  'gm_notes',
  {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    scope: text('scope').notNull().default('session'),
    content: text('content').notNull().default(''),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('gm_notes_campaign_scope_uidx').on(t.campaignId, t.scope)]
);

export const compelMarks = pgTable(
  'compel_marks',
  {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    sessionNumber: integer('session_number').notNull().default(1),
    characterId: text('character_id').references(() => characters.id, { onDelete: 'cascade' }),
    kind: text('kind').$type<'impulse' | 'revelry' | 'reminder'>().notNull(),
    key: text('key').notNull(),
    marked: boolean('marked').notNull().default(false),
  },
  (t) => [
    index('compel_marks_campaign_idx').on(t.campaignId),
    uniqueIndex('compel_marks_unique_uidx').on(
      t.campaignId,
      t.sessionNumber,
      t.kind,
      t.key
    ),
  ]
);

export const majorInvasions = pgTable(
  'major_invasions',
  {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    title: text('title').notNull(),
    tier: integer('tier').notNull().default(1),
    status: text('status').$type<'planned' | 'underway' | 'repelled'>().notNull().default('planned'),
    tokenFile: text('token_file'),
  },
  (t) => [index('major_invasions_campaign_idx').on(t.campaignId)]
);
