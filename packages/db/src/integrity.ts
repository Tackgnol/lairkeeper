import { CALLING_KEYS } from '@wo/rules';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import type { Database } from '#client';
import {
  refAbilities,
  refCallings,
  refDowntimeActivities,
  refDungeonThemes,
  refRaidGoals,
  refRaidPlans,
  refRooms,
  refRulesDocuments,
} from '#schema';

export const refCallingDataSchema = z.object({
  name: z.string().min(1),
  growth_paths: z
    .array(z.object({ key: z.string().min(1), name: z.string().min(1) }))
    .min(1)
    .optional(),
  sheet_differences: z
    .object({
      growth_paths_rule: z.string().min(1).optional(),
    })
    .optional(),
});

export const refAbilityDataSchema = z.object({
  name: z.string().min(1),
  effect: z.string().min(1),
});

export const refPersonalityListsSchema = z.object({
  pc_dark_impulses: z.array(z.string().min(1)).min(1),
  pc_revelries: z.array(z.string().min(1)).min(1),
});

export const refThemeDataSchema = z.object({
  name: z.string().min(1),
  core: z.object({
    name: z.string().min(1),
  }),
});

export const refRoomDataSchema = z.object({
  name: z.string().min(1),
  materials_examples: z.array(z.string()).default([]),
});

export const refRaidPlanDataSchema = z.object({
  name: z.string().min(1),
  desc: z.string().min(1),
  questions: z.array(z.string()),
  review_criterion: z.string().min(1),
  review: z.record(z.string(), z.string()),
});

export const refRaidGoalDataSchema = z.object({
  label: z.string().min(1),
});

export const refDowntimeActivityDataSchema = z.object({
  name: z.string().min(1),
});

const REQUIRED_THEMES = ['enclave', 'forge', 'hideout', 'stronghold', 'temple'] as const;

/** Error thrown at startup when required reference tables are unseeded or malformed. */
export class ReferenceDataIntegrityError extends Error {
  readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(
      `Reference data integrity check failed (${issues.length} issue${issues.length === 1 ? '' : 's'}):\n- ${issues.join('\n- ')}`
    );
    this.name = 'ReferenceDataIntegrityError';
    this.issues = issues;
  }
}

/** Verify all required seeded reference data exists and matches its Zod contract before serving traffic. */
export async function verifyReferenceData(db: Database): Promise<void> {
  const issues: string[] = [];

  const [callings, coreAbilities, themes, rooms, plans, goals, activities, ruleDocs] =
    await Promise.all([
      db.select().from(refCallings),
      db.select().from(refAbilities).where(eq(refAbilities.core, true)),
      db.select().from(refDungeonThemes),
      db.select().from(refRooms),
      db.select().from(refRaidPlans),
      db.select().from(refRaidGoals),
      db.select().from(refDowntimeActivities),
      db.select().from(refRulesDocuments),
    ]);

  const callingByKey = new Map(callings.map((c) => [c.key, c]));
  const coreAbilityByCalling = new Map(coreAbilities.map((a) => [a.callingKey, a]));

  for (const key of CALLING_KEYS) {
    const calling = callingByKey.get(key);
    const parsedCalling = calling ? refCallingDataSchema.safeParse(calling.data) : null;
    if (!calling) {
      issues.push(`ref_callings missing required calling '${key}'`);
    } else if (!parsedCalling?.success) {
      issues.push(`ref_callings['${key}'].data missing required 'name'`);
    }

    const usesGrowthPaths = Boolean(
      parsedCalling?.success &&
        parsedCalling.data.growth_paths?.length &&
        parsedCalling.data.sheet_differences?.growth_paths_rule
    );
    const core = coreAbilityByCalling.get(key);
    if (!core && !usesGrowthPaths) {
      issues.push(`ref_abilities missing core ability (and no growth_paths) for calling '${key}'`);
    } else if (core && !refAbilityDataSchema.safeParse(core.data).success) {
      issues.push(`ref_abilities core ability '${core.key}' for '${key}' missing 'name' or 'effect'`);
    }
  }

  const ruleDocByKey = new Map(ruleDocs.map((d) => [d.key, d]));
  const personalityDoc = ruleDocByKey.get('personality_lists');
  if (!personalityDoc) {
    issues.push(`ref_rules_documents missing 'personality_lists'`);
  } else if (!refPersonalityListsSchema.safeParse(personalityDoc.data).success) {
    issues.push(`ref_rules_documents['personality_lists'] missing valid pc_dark_impulses/pc_revelries`);
  }
  if (!ruleDocByKey.has('blowback_calamity')) {
    issues.push(`ref_rules_documents missing 'blowback_calamity'`);
  }

  const themeByKey = new Map(themes.map((t) => [t.key, t]));
  for (const key of REQUIRED_THEMES) {
    const theme = themeByKey.get(key);
    if (!theme) {
      issues.push(`ref_dungeon_themes missing '${key}'`);
    } else if (!refThemeDataSchema.safeParse(theme.data).success) {
      issues.push(`ref_dungeon_themes['${key}'].data missing 'name' or 'core.name'`);
    }
  }

  if (rooms.length === 0) {
    issues.push('ref_rooms is empty');
  } else {
    for (const room of rooms) {
      if (!refRoomDataSchema.safeParse(room.data).success) {
        issues.push(`ref_rooms['${room.key}'].data missing 'name'`);
      }
    }
  }

  if (plans.length === 0) {
    issues.push('ref_raid_plans is empty');
  } else {
    for (const plan of plans) {
      if (!refRaidPlanDataSchema.safeParse(plan.data).success) {
        issues.push(`ref_raid_plans['${plan.key}'].data failed schema validation`);
      }
    }
  }

  if (goals.length === 0) {
    issues.push('ref_raid_goals is empty');
  } else {
    for (const goal of goals) {
      if (!refRaidGoalDataSchema.safeParse(goal.data).success) {
        issues.push(`ref_raid_goals['${goal.key}'].data missing 'label'`);
      }
    }
  }

  if (activities.length === 0) {
    issues.push('ref_downtime_activities is empty');
  } else {
    for (const activity of activities) {
      if (!refDowntimeActivityDataSchema.safeParse(activity.data).success) {
        issues.push(`ref_downtime_activities['${activity.key}'].data missing 'name'`);
      }
    }
  }

  if (issues.length > 0) {
    throw new ReferenceDataIntegrityError(issues);
  }
}
