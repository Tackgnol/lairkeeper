import { useMemo, useState, type ReactNode } from 'react';
import { IntentErrorContext, type ActionErrorResult } from './intent-error';

/** Hold the last refused action, shared by plain forms and fetcher submissions. */
export function IntentErrorProvider({ children }: { children: ReactNode }) {
  const [error, setError] = useState<ActionErrorResult | null>(null);
  const value = useMemo(() => ({ error, report: setError }), [error]);
  return <IntentErrorContext.Provider value={value}>{children}</IntentErrorContext.Provider>;
}
