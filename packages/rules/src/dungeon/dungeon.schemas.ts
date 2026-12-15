import { themeRoomDefenseKindSchema } from '@wo/contracts';
import { z } from 'zod';

export const PROJECT_REQUIREMENT_KINDS = ['single_action', 'clock'] as const;
export const projectRequirementKindSchema = z.enum(PROJECT_REQUIREMENT_KINDS);

export const projectRequirementSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('single_action'), segments: z.literal(0) }),
  z.object({ kind: z.literal('clock'), segments: z.union([z.literal(4), z.literal(8)]) }),
]);

export const themeRoomDefenseSchema = z.object({
  kind: themeRoomDefenseKindSchema,
  tier: z.number().int().min(1).max(4),
});
