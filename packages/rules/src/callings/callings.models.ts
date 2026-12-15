import type { z } from 'zod';
import type {
  braineaterStateSchema,
  callingKeySchema,
  callingStateSchema,
  crafterStateSchema,
  doomseekerStateSchema,
  facestealerStateSchema,
  goldmongerStateSchema,
  hunterStateSchema,
  shamanStateSchema,
  standardEmptyStateSchema,
  warlockStateSchema,
  zealotStateSchema,
} from '#callings/callings.schemas';

export type CallingKey = z.infer<typeof callingKeySchema>;
export type StandardEmptyState = z.infer<typeof standardEmptyStateSchema>;
export type CrafterState = z.infer<typeof crafterStateSchema>;
export type HunterState = z.infer<typeof hunterStateSchema>;
export type ShamanState = z.infer<typeof shamanStateSchema>;
export type WarlockState = z.infer<typeof warlockStateSchema>;
export type ZealotState = z.infer<typeof zealotStateSchema>;
export type BraineaterState = z.infer<typeof braineaterStateSchema>;
export type DoomseekerState = z.infer<typeof doomseekerStateSchema>;
export type FacestealerState = z.infer<typeof facestealerStateSchema>;
export type GoldmongerState = z.infer<typeof goldmongerStateSchema>;
export type CallingState = z.infer<typeof callingStateSchema>;
export type CallingStateInput = z.input<typeof callingStateSchema>;
