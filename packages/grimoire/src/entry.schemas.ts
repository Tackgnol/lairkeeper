import { roleSchema } from '@wo/contracts';
import { cycleStepKeySchema } from '@wo/rules';
import { z } from 'zod';

export const SCREEN_IDS = [
  'setup',
  'cycle',
  'dungeon',
  'raid',
  'fallout',
  'invasion',
  'factions',
  'gm',
  'character',
  'build',
  'my-sheet',
  'raid-vote',
  'duty',
  'downtime',
] as const;

export const screenIdSchema = z.enum(SCREEN_IDS);

export const GRIMOIRE_LOCALES = ['en', 'pl'] as const;
export const grimoireLocaleSchema = z.enum(GRIMOIRE_LOCALES);

export const momentSchema = z.object({
  screen: screenIdSchema,
  step: cycleStepKeySchema.optional(),
  role: roleSchema.optional(),
  state: z.record(z.string(), z.string()).optional(),
});

export const nowLineSchema = z.string().min(1).max(220);

export const ruleTableRowSchema = z.object({
  label: z.string().min(1),
  text: z.string().min(1),
});

export const ruleTableSchema = z.object({
  caption: z.string().min(1),
  rows: z.array(ruleTableRowSchema).min(1),
});

export const ruleSourceDocSchema = z.enum([
  'Rules Reference 1.4',
  'Calling Sheets 1.4',
  'Dungeon Sheets 1.4',
  'Faction Sheets 1.4',
  'GM Sheet 1.4',
]);

export const ruleSourceSchema = z.object({
  doc: ruleSourceDocSchema,
  page: z.number().int().positive(),
});

export const grimoireEntrySchema = z.object({
  key: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  title: z.string().min(1).max(60),
  crumb: z.array(z.string().min(1)).min(1).max(4),
  appliesTo: z.array(momentSchema).default([]),
  priority: z.number().int().default(0),
  now: z.object({
    gm: z.array(nowLineSchema).max(4).optional(),
    player: z.array(nowLineSchema).max(4).optional(),
    table: z.array(nowLineSchema).max(4).optional(),
  }),
  values: z.array(z.string().min(1)).default([]),
  rule: z.object({
    quote: z.string().min(1),
    list: z.array(z.string().min(1)).optional(),
    table: ruleTableSchema.optional(),
    source: ruleSourceSchema,
  }),
  gm: z.string().min(1).optional(),
  related: z.array(z.string().min(1)).max(5).default([]),
  keywords: z.array(z.string().min(1)).default([]),
});
