import type { AbilityGrants } from '@wo/rules';
import { boolean, integer, jsonb, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';

export const refCallings = pgTable(
  'ref_callings',
  {
    id: text('id').primaryKey(),
    key: text('key').notNull(),
    campaignId: text('campaign_id'),
    nameKey: text('name_key').notNull(),
    callingType: text('calling_type').notNull(),
    tagline: text('tagline').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  },
  (t) => [uniqueIndex('ref_callings_key_campaign_uidx').on(t.key, t.campaignId)]
);

export const refAbilities = pgTable(
  'ref_abilities',
  {
    id: text('id').primaryKey(),
    key: text('key').notNull(),
    campaignId: text('campaign_id'),
    nameKey: text('name_key').notNull(),
    callingKey: text('calling_key').notNull(),
    core: boolean('core').notNull().default(false),
    grants: jsonb('grants').$type<AbilityGrants | null>(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  },
  (t) => [uniqueIndex('ref_abilities_key_campaign_uidx').on(t.key, t.campaignId)]
);

export const refDungeonThemes = pgTable(
  'ref_dungeon_themes',
  {
    id: text('id').primaryKey(),
    key: text('key').notNull(),
    campaignId: text('campaign_id'),
    nameKey: text('name_key').notNull(),
    tagline: text('tagline').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  },
  (t) => [uniqueIndex('ref_dungeon_themes_key_campaign_uidx').on(t.key, t.campaignId)]
);

export const refRooms = pgTable(
  'ref_rooms',
  {
    id: text('id').primaryKey(),
    key: text('key').notNull(),
    campaignId: text('campaign_id'),
    nameKey: text('name_key').notNull(),
    tier: integer('tier'),
    themeKey: text('theme_key'),
    actsAs: text('acts_as'),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  },
  (t) => [uniqueIndex('ref_rooms_key_campaign_uidx').on(t.key, t.campaignId)]
);

export const refRaidPlans = pgTable(
  'ref_raid_plans',
  {
    id: text('id').primaryKey(),
    key: text('key').notNull(),
    campaignId: text('campaign_id'),
    nameKey: text('name_key').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  },
  (t) => [uniqueIndex('ref_raid_plans_key_campaign_uidx').on(t.key, t.campaignId)]
);

export const refRaidGoals = pgTable(
  'ref_raid_goals',
  {
    id: text('id').primaryKey(),
    key: text('key').notNull(),
    campaignId: text('campaign_id'),
    nameKey: text('name_key').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  },
  (t) => [uniqueIndex('ref_raid_goals_key_campaign_uidx').on(t.key, t.campaignId)]
);

export const refMinionJobs = pgTable(
  'ref_minion_jobs',
  {
    id: text('id').primaryKey(),
    key: text('key').notNull(),
    campaignId: text('campaign_id'),
    nameKey: text('name_key').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  },
  (t) => [uniqueIndex('ref_minion_jobs_key_campaign_uidx').on(t.key, t.campaignId)]
);

export const refMinionUpgrades = pgTable(
  'ref_minion_upgrades',
  {
    id: text('id').primaryKey(),
    key: text('key').notNull(),
    campaignId: text('campaign_id'),
    nameKey: text('name_key').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  },
  (t) => [uniqueIndex('ref_minion_upgrades_key_campaign_uidx').on(t.key, t.campaignId)]
);

export const refAdventurerClasses = pgTable(
  'ref_adventurer_classes',
  {
    id: text('id').primaryKey(),
    key: text('key').notNull(),
    campaignId: text('campaign_id'),
    nameKey: text('name_key').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  },
  (t) => [uniqueIndex('ref_adventurer_classes_key_campaign_uidx').on(t.key, t.campaignId)]
);

export const refGods = pgTable(
  'ref_gods',
  {
    id: text('id').primaryKey(),
    key: text('key').notNull(),
    campaignId: text('campaign_id'),
    nameKey: text('name_key').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  },
  (t) => [uniqueIndex('ref_gods_key_campaign_uidx').on(t.key, t.campaignId)]
);

export const refDowntimeActivities = pgTable(
  'ref_downtime_activities',
  {
    id: text('id').primaryKey(),
    key: text('key').notNull(),
    campaignId: text('campaign_id'),
    nameKey: text('name_key').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  },
  (t) => [uniqueIndex('ref_downtime_activities_key_campaign_uidx').on(t.key, t.campaignId)]
);

export const refAttributes = pgTable(
  'ref_attributes',
  {
    id: text('id').primaryKey(),
    key: text('key').notNull(),
    campaignId: text('campaign_id'),
    nameKey: text('name_key').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  },
  (t) => [uniqueIndex('ref_attributes_key_campaign_uidx').on(t.key, t.campaignId)]
);

export const refActions = pgTable(
  'ref_actions',
  {
    id: text('id').primaryKey(),
    key: text('key').notNull(),
    campaignId: text('campaign_id'),
    nameKey: text('name_key').notNull(),
    attributeKey: text('attribute_key').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  },
  (t) => [uniqueIndex('ref_actions_key_campaign_uidx').on(t.key, t.campaignId)]
);

export const refCycleSteps = pgTable(
  'ref_cycle_steps',
  {
    id: text('id').primaryKey(),
    key: text('key').notNull(),
    campaignId: text('campaign_id'),
    nameKey: text('name_key').notNull(),
    stepOrder: integer('step_order').notNull(),
    phaseKey: text('phase_key').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  },
  (t) => [uniqueIndex('ref_cycle_steps_key_campaign_uidx').on(t.key, t.campaignId)]
);

export const refRulesDocuments = pgTable(
  'ref_rules_documents',
  {
    id: text('id').primaryKey(),
    key: text('key').notNull(),
    campaignId: text('campaign_id'),
    category: text('category').notNull(),
    nameKey: text('name_key').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  },
  (t) => [uniqueIndex('ref_rules_documents_key_campaign_uidx').on(t.key, t.campaignId)]
);
