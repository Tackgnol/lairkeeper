import type { CallingKey, CallingState } from '#callings/callings.models';
import { callingStateSchema } from '#callings/callings.schemas';

export * from '#callings/callings.schemas';
export * from '#callings/callings.models';

/** Derive the initial calling_state directly from the calling's Zod schema defaults. */
export function defaultCallingState(callingKey: CallingKey): CallingState {
  return callingStateSchema.parse({ calling: callingKey });
}

/** Validate raw JSON state against the calling's Zod schema. */
export function parseCallingState(raw: unknown): CallingState {
  return callingStateSchema.parse(raw);
}
