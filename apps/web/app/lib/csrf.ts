import { createContext, useContext } from 'react';

export const CsrfContext = createContext<string>('');

/** Return the request-scoped CSRF token provided by the root loader. */
export function useCsrfToken(): string {
  return useContext(CsrfContext);
}
