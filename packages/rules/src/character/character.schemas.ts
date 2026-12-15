import { z } from 'zod';

export const attributeKeySchema = z.enum(['brains', 'muscles', 'guts']);
export const sheetModeSchema = z.enum(['standard', 'solo', 'valiant']);

export const abilityGrantsSchema = z
  .object({
    extra_downtime_action: z.string().optional(),
    gold_cap: z.number().optional(),
    defenses: z.number().optional(),
    gear_slots: z.number().optional(),
    supply_slots: z.number().optional(),
    restricted_supply_slots: z.number().optional(),
    replaces_minions: z.string().optional(),
    minion_upgrades: z.array(z.string()).optional(),
    edges_pick: z.number().optional(),
    ally_project_ticks_per_downtime: z.number().optional(),
    tracker: z.string().optional(),
    special_clock: z
      .union([z.string(), z.object({ name: z.string(), segments: z.number() })])
      .optional(),
  })
  .passthrough();
