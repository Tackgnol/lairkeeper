import { z } from 'zod';

export const CALLING_KEYS = [
  'brute',
  'conniver',
  'crafter',
  'hunter',
  'marauder',
  'shadow',
  'shaman',
  'warlock',
  'zealot',
  'braineater',
  'doomseeker',
  'facestealer',
  'goldmonger',
] as const;

export const callingKeySchema = z.enum(CALLING_KEYS);

export const standardEmptyStateSchema = z.object({
  calling: z.enum(['brute', 'conniver', 'marauder', 'shadow']),
  companionUpgrades: z.array(z.string()).default([]),
});

export const crafterStateSchema = z.object({
  calling: z.literal('crafter'),
  prototypeClockName: z.string().default(''),
  prototypeClockFilled: z.number().int().min(0).max(8).default(0),
  prototypeClockSize: z.number().int().min(4).max(8).default(6),
});

export const hunterStateSchema = z.object({
  calling: z.literal('hunter'),
  petName: z.string().default(''),
  petTricks: z.array(z.string()).default([]),
  // RULES-GAP R6: Companion upgrades stored as a plain tick list.
  companionUpgrades: z.array(z.string()).default([]),
});

export const shamanStateSchema = z.object({
  calling: z.literal('shaman'),
  magicPaths: z.array(z.string()).default([]),
  spiritName: z.string().default(''),
  spiritPowers: z
    .array(
      z.object({
        name: z.string(),
        usedThisCycle: z.boolean(),
      })
    )
    .default([]),
});

export const warlockStateSchema = z.object({
  calling: z.literal('warlock'),
  magicPaths: z.array(z.string()).default([]),
  reapedSoul: z.boolean().default(false),
  familiarName: z.string().default(''),
  familiarActions: z.array(z.string()).default([]),
});

export const zealotStateSchema = z.object({
  calling: z.literal('zealot'),
  deityKey: z.string().default(''),
  // RULES-GAP R4: God domains are free text (not in CC0 sheets).
  domains: z.array(z.string()).default([]),
  defilerClockFilled: z.number().int().min(0).max(4).default(0),
});

export const braineaterStateSchema = z.object({
  calling: z.literal('braineater'),
  disciplines: z.array(z.enum(['deceive', 'dominate', 'control', 'read'])).default([]),
  thrallName: z.string().default(''),
});

export const doomseekerStateSchema = z.object({
  calling: z.literal('doomseeker'),
  eyeRays: z.record(z.string(), z.number().int().min(0).max(3)).default({}),
  guardianXp: z.number().int().min(0).max(3).default(0),
});

export const facestealerStateSchema = z.object({
  calling: z.literal('facestealer'),
  hasImpulse: z.literal(false).default(false),
  faces: z.tuple([z.string(), z.string(), z.string()]).default(['', '', '']),
});

// RULES-GAP R8: Labelled "Growth"; printed size step typo ("tier 0, tier 1, tier 3") corrected to 0..3.
export const GOLDMONGER_SIZE_STEPS = ['tier 0', 'tier 1', 'tier 2', 'tier 3'] as const;

export const goldmongerStateSchema = z.object({
  calling: z.literal('goldmonger'),
  dragonType: z.string().default(''),
  sizeStep: z.number().int().min(0).max(3).default(0),
  growthPaths: z.record(z.string(), z.number().int().min(0).max(3)).default({}),
  noGold: z.literal(true).default(true),
});

export const callingStateSchema = z.discriminatedUnion('calling', [
  standardEmptyStateSchema,
  crafterStateSchema,
  hunterStateSchema,
  shamanStateSchema,
  warlockStateSchema,
  zealotStateSchema,
  braineaterStateSchema,
  doomseekerStateSchema,
  facestealerStateSchema,
  goldmongerStateSchema,
]);
