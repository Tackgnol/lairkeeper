import { REFUSAL_CODES } from '@wo/contracts';
import { createContext, useContext } from 'react';
import { z } from 'zod';

/** Every way a campaign action can be refused; each code has an `errors.*` translation. */
export const ACTION_ERROR_CODES = ['invalidInput', 'unknownIntent', ...REFUSAL_CODES] as const;

const actionErrorSchema = z.object({
  ok: z.literal(false),
  field: z.string(),
  message: z.string(),
  // A tab older than the server can meet a code it does not know; still show that the action failed.
  code: z.enum(ACTION_ERROR_CODES).catch('invalidInput'),
});

export type ActionErrorResult = z.infer<typeof actionErrorSchema>;

export interface IntentErrorContextValue {
  error: ActionErrorResult | null;
  report: (error: ActionErrorResult | null) => void;
}

export const IntentErrorContext = createContext<IntentErrorContextValue>({
  error: null,
  report: () => {},
});

/** Read or report the last refused campaign action. */
export function useIntentError(): IntentErrorContextValue {
  return useContext(IntentErrorContext);
}

/** Return action data as a failure when the server refused the action, otherwise null. */
export function asActionError(value: unknown): ActionErrorResult | null {
  return actionErrorSchema.safeParse(value).data ?? null;
}
