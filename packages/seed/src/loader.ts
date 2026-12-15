import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  refAbilities,
  refActions,
  refAdventurerClasses,
  refAttributes,
  refCallings,
  refCycleSteps,
  refDowntimeActivities,
  refDungeonThemes,
  refGods,
  refMinionJobs,
  refMinionUpgrades,
  refRaidGoals,
  refRaidPlans,
  refRooms,
  refRulesDocuments,
  type Database,
} from '@wo/db';
import { abilityGrantsSchema } from '@wo/rules';
import { z } from 'zod';

export const seedDataDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../data'
);

const attributeSchema = z.object({
  key: z.string(),
  name: z.string(),
  descriptor: z.string(),
  actions: z.array(z.string()),
  notes: z.string().optional(),
});

const actionSchema = z.object({
  key: z.string(),
  name: z.string(),
  adverb: z.string(),
  attribute: z.string(),
});

const callingSchema = z.object({
  key: z.string(),
  name: z.string(),
  tagline: z.string(),
  type: z.string(),
  flashback: z.string(),
  ability_keys: z.array(z.string()),
  source: z.string().optional(),
}).passthrough();

const abilitySchema = z.object({
  key: z.string(),
  name: z.string(),
  effect: z.string(),
  core: z.boolean(),
  calling: z.string(),
  grants: abilityGrantsSchema.optional(),
}).passthrough();

const themeSchema = z.object({
  key: z.string(),
  name: z.string(),
  tagline: z.string(),
  core: z.record(z.string(), z.unknown()),
  room_keys: z.array(z.string()),
}).passthrough();

const roomSchema = z.object({
  key: z.string(),
  name: z.string(),
  tier: z.number().int().nullable(),
  theme: z.string().nullable(),
  effect: z.string(),
  acts_as: z.string().optional(),
}).passthrough();

const raidsFileSchema = z.object({
  goals_examples: z.array(z.string()),
  plans: z.array(
    z.object({
      key: z.string(),
      name: z.string(),
      desc: z.string(),
      questions: z.array(z.string()),
      review_criterion: z.string(),
      review: z.record(z.string(), z.string()),
    })
  ),
}).passthrough();

const minionsFileSchema = z.object({
  jobs: z.array(z.string()),
  upgrades: z.array(z.object({ key: z.string(), name: z.string(), effect: z.string() }).passthrough()),
}).passthrough();

const adventurersFileSchema = z.object({
  classes: z.array(z.string()),
}).passthrough();

const godsFileSchema = z.object({
  gods: z.array(z.object({ key: z.string(), name: z.string(), artifact: z.string() }).passthrough()),
}).passthrough();

const downtimeFileSchema = z.object({
  activities: z.array(z.object({ key: z.string(), name: z.string() }).passthrough()),
}).passthrough();

const cyclePhasesFileSchema = z.object({
  phases: z.array(
    z.object({
      key: z.string(),
      order: z.number(),
      name: z.string(),
      gm_sheet_steps: z.array(z.string()),
    }).passthrough()
  ),
}).passthrough();

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

async function readJson(fileName: string): Promise<unknown> {
  const content = await fs.readFile(path.join(seedDataDir, fileName), 'utf8');
  return JSON.parse(content) as unknown;
}

export interface SeedSummary {
  inserted: number;
  counts: {
    attributes: number;
    actions: number;
    callings: number;
    abilities: number;
    themes: number;
    rooms: number;
    raidPlans: number;
    raidGoals: number;
    minionJobs: number;
    minionUpgrades: number;
    adventurerClasses: number;
    gods: number;
    downtimeActivities: number;
    cycleSteps: number;
    rulesDocuments: number;
  };
  i18nRules: Record<string, string>;
}

const RULE_DOC_FILES = [
  'rolls.json',
  'position_effect.json',
  'consequences.json',
  'character_tracks.json',
  'xp_triggers.json',
  'personality_lists.json',
  'monster_races.json',
  'dungeon_sheet.json',
  'dungeon_parts.json',
  'imps.json',
  'blowback_calamity.json',
  'discoveries.json',
  'invasion.json',
  'factions.json',
  'gm_sheet.json',
  'dark_arts.json',
  'mode_big_bad_wicked_one.json',
  'mode_wandering_ones.json',
  'mode_valiant_ones.json',
] as const;

/** Validate all 31 seed JSON files with Zod and idempotently load them into reference tables. */
export async function seedReferenceData(
  db: Database,
  options?: { writeI18nRulesPath?: string }
): Promise<SeedSummary> {
  const attributes = z.array(attributeSchema).parse(await readJson('attributes.json'));
  const actions = z.array(actionSchema).parse(await readJson('actions.json'));
  const callings = z.array(callingSchema).parse(await readJson('callings.json'));
  const abilities = z.array(abilitySchema).parse(await readJson('abilities.json'));
  const themes = z.array(themeSchema).parse(await readJson('dungeon_themes.json'));
  const rooms = z.array(roomSchema).parse(await readJson('rooms.json'));
  const raidsFile = raidsFileSchema.parse(await readJson('raids.json'));
  const minionsFile = minionsFileSchema.parse(await readJson('minions.json'));
  const adventurersFile = adventurersFileSchema.parse(await readJson('adventurers.json'));
  const godsFile = godsFileSchema.parse(await readJson('gods.json'));
  const downtimeFile = downtimeFileSchema.parse(await readJson('downtime.json'));
  const cycleFile = cyclePhasesFileSchema.parse(await readJson('cycle_phases.json'));

  let inserted = 0;
  const i18nRules: Record<string, string> = {};

  for (const attr of attributes) {
    const nameKey = `rules.attribute.${attr.key}`;
    i18nRules[nameKey] = attr.name;
    const res = await db
      .insert(refAttributes)
      .values({ id: `core:attr:${attr.key}`, key: attr.key, campaignId: null, nameKey, data: attr })
      .onConflictDoNothing({ target: refAttributes.id })
      .returning({ id: refAttributes.id });
    inserted += res.length;
  }

  for (const act of actions) {
    const nameKey = `rules.action.${act.key}`;
    i18nRules[nameKey] = act.name;
    const res = await db
      .insert(refActions)
      .values({
        id: `core:act:${act.key}`,
        key: act.key,
        campaignId: null,
        nameKey,
        attributeKey: act.attribute,
        data: act,
      })
      .onConflictDoNothing({ target: refActions.id })
      .returning({ id: refActions.id });
    inserted += res.length;
  }

  for (const calling of callings) {
    const nameKey = `rules.calling.${calling.key}`;
    i18nRules[nameKey] = calling.name;
    const res = await db
      .insert(refCallings)
      .values({
        id: `core:calling:${calling.key}`,
        key: calling.key,
        campaignId: null,
        nameKey,
        callingType: calling.type,
        tagline: calling.tagline,
        data: calling,
      })
      .onConflictDoNothing({ target: refCallings.id })
      .returning({ id: refCallings.id });
    inserted += res.length;
  }

  for (const ability of abilities) {
    const nameKey = `rules.ability.${ability.key}`;
    i18nRules[nameKey] = ability.name;
    const res = await db
      .insert(refAbilities)
      .values({
        id: `core:ability:${ability.key}`,
        key: ability.key,
        campaignId: null,
        nameKey,
        callingKey: ability.calling,
        core: ability.core,
        grants: ability.grants ?? null,
        data: ability,
      })
      .onConflictDoNothing({ target: refAbilities.id })
      .returning({ id: refAbilities.id });
    inserted += res.length;
  }

  for (const theme of themes) {
    const nameKey = `rules.theme.${theme.key}`;
    i18nRules[nameKey] = theme.name;
    const res = await db
      .insert(refDungeonThemes)
      .values({
        id: `core:theme:${theme.key}`,
        key: theme.key,
        campaignId: null,
        nameKey,
        tagline: theme.tagline,
        data: theme,
      })
      .onConflictDoNothing({ target: refDungeonThemes.id })
      .returning({ id: refDungeonThemes.id });
    inserted += res.length;
  }

  for (const room of rooms) {
    const nameKey = `rules.room.${room.key}`;
    i18nRules[nameKey] = room.name;
    const res = await db
      .insert(refRooms)
      .values({
        id: `core:room:${room.key}`,
        key: room.key,
        campaignId: null,
        nameKey,
        tier: room.tier,
        themeKey: room.theme,
        actsAs: room.acts_as ?? null,
        data: room,
      })
      .onConflictDoNothing({ target: refRooms.id })
      .returning({ id: refRooms.id });
    inserted += res.length;
  }

  for (const plan of raidsFile.plans) {
    const nameKey = `rules.raid_plan.${plan.key}`;
    i18nRules[nameKey] = plan.name;
    const res = await db
      .insert(refRaidPlans)
      .values({
        id: `core:raid_plan:${plan.key}`,
        key: plan.key,
        campaignId: null,
        nameKey,
        data: plan,
      })
      .onConflictDoNothing({ target: refRaidPlans.id })
      .returning({ id: refRaidPlans.id });
    inserted += res.length;
  }

  for (const goal of raidsFile.goals_examples) {
    const key = slugify(goal);
    const nameKey = `rules.raid_goal.${key}`;
    i18nRules[nameKey] = goal;
    const res = await db
      .insert(refRaidGoals)
      .values({
        id: `core:raid_goal:${key}`,
        key,
        campaignId: null,
        nameKey,
        data: { key, label: goal },
      })
      .onConflictDoNothing({ target: refRaidGoals.id })
      .returning({ id: refRaidGoals.id });
    inserted += res.length;
  }

  for (const job of minionsFile.jobs) {
    const key = slugify(job);
    const nameKey = `rules.minion_job.${key}`;
    i18nRules[nameKey] = job;
    const res = await db
      .insert(refMinionJobs)
      .values({
        id: `core:minion_job:${key}`,
        key,
        campaignId: null,
        nameKey,
        data: { key, name: job },
      })
      .onConflictDoNothing({ target: refMinionJobs.id })
      .returning({ id: refMinionJobs.id });
    inserted += res.length;
  }

  for (const upgrade of minionsFile.upgrades) {
    const nameKey = `rules.minion_upgrade.${upgrade.key}`;
    i18nRules[nameKey] = upgrade.name;
    const res = await db
      .insert(refMinionUpgrades)
      .values({
        id: `core:minion_upgrade:${upgrade.key}`,
        key: upgrade.key,
        campaignId: null,
        nameKey,
        data: upgrade,
      })
      .onConflictDoNothing({ target: refMinionUpgrades.id })
      .returning({ id: refMinionUpgrades.id });
    inserted += res.length;
  }

  for (const advClass of adventurersFile.classes) {
    const key = slugify(advClass);
    const nameKey = `rules.adventurer_class.${key}`;
    i18nRules[nameKey] = advClass;
    const res = await db
      .insert(refAdventurerClasses)
      .values({
        id: `core:adv_class:${key}`,
        key,
        campaignId: null,
        nameKey,
        data: { key, name: advClass },
      })
      .onConflictDoNothing({ target: refAdventurerClasses.id })
      .returning({ id: refAdventurerClasses.id });
    inserted += res.length;
  }

  for (const god of godsFile.gods) {
    const nameKey = `rules.god.${god.key}`;
    i18nRules[nameKey] = god.name;
    const res = await db
      .insert(refGods)
      .values({
        id: `core:god:${god.key}`,
        key: god.key,
        campaignId: null,
        nameKey,
        data: god,
      })
      .onConflictDoNothing({ target: refGods.id })
      .returning({ id: refGods.id });
    inserted += res.length;
  }

  for (const act of downtimeFile.activities) {
    const nameKey = `rules.downtime.${act.key}`;
    i18nRules[nameKey] = act.name;
    const res = await db
      .insert(refDowntimeActivities)
      .values({
        id: `core:downtime:${act.key}`,
        key: act.key,
        campaignId: null,
        nameKey,
        data: act,
      })
      .onConflictDoNothing({ target: refDowntimeActivities.id })
      .returning({ id: refDowntimeActivities.id });
    inserted += res.length;
  }

  let stepOrder = 0;
  for (const phase of cycleFile.phases) {
    for (const stepLabel of phase.gm_sheet_steps) {
      const key = `${phase.key}_${slugify(stepLabel)}`;
      const nameKey = `rules.cycle_step.${key}`;
      i18nRules[nameKey] = stepLabel;
      const res = await db
        .insert(refCycleSteps)
        .values({
          id: `core:cycle_step:${key}`,
          key,
          campaignId: null,
          nameKey,
          stepOrder,
          phaseKey: phase.key,
          data: { phaseKey: phase.key, phaseName: phase.name, label: stepLabel },
        })
        .onConflictDoNothing({ target: refCycleSteps.id })
        .returning({ id: refCycleSteps.id });
      inserted += res.length;
      stepOrder += 1;
    }
  }

  for (const fileName of RULE_DOC_FILES) {
    const key = fileName.replace(/\.json$/, '');
    const doc = z.record(z.string(), z.unknown()).parse(await readJson(fileName));
    const nameKey = `rules.doc.${key}`;
    i18nRules[nameKey] = key;
    const res = await db
      .insert(refRulesDocuments)
      .values({
        id: `core:doc:${key}`,
        key,
        campaignId: null,
        category: key,
        nameKey,
        data: doc,
      })
      .onConflictDoNothing({ target: refRulesDocuments.id })
      .returning({ id: refRulesDocuments.id });
    inserted += res.length;
  }

  if (options?.writeI18nRulesPath) {
    await fs.mkdir(path.dirname(options.writeI18nRulesPath), { recursive: true });
    await fs.writeFile(
      options.writeI18nRulesPath,
      JSON.stringify(i18nRules, null, 2) + '\n',
      'utf8'
    );
  }

  return {
    inserted,
    counts: {
      attributes: attributes.length,
      actions: actions.length,
      callings: callings.length,
      abilities: abilities.length,
      themes: themes.length,
      rooms: rooms.length,
      raidPlans: raidsFile.plans.length,
      raidGoals: raidsFile.goals_examples.length,
      minionJobs: minionsFile.jobs.length,
      minionUpgrades: minionsFile.upgrades.length,
      adventurerClasses: adventurersFile.classes.length,
      gods: godsFile.gods.length,
      downtimeActivities: downtimeFile.activities.length,
      cycleSteps: stepOrder,
      rulesDocuments: RULE_DOC_FILES.length,
    },
    i18nRules,
  };
}
