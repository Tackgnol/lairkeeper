import { createContext, useContext } from 'react';
import type { ActionErrorResult } from './define-action';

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
  return typeof value === 'object' && value !== null && 'ok' in value && value.ok === false
    ? (value as ActionErrorResult)
    : null;
}
