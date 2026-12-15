import { useCallback } from 'react';
import { useFetcher } from 'react-router';
import { useCsrfToken } from './csrf';

export interface IntentSubmitResult<T> {
  readonly data: T | undefined;
  readonly state: 'idle' | 'submitting' | 'loading';
  readonly submitIntent: (fields: Record<string, string>) => void;
}

/** Wraps React Router useFetcher with automatic CSRF token injection for intent-based POST actions. */
export function useIntentSubmit<T = unknown>(): IntentSubmitResult<T> {
  const csrfToken = useCsrfToken();
  const fetcher = useFetcher<T>();

  const submitIntent = useCallback(
    (fields: Record<string, string>) => {
      const fd = new FormData();
      fd.set('_csrf', csrfToken);
      for (const [key, value] of Object.entries(fields)) {
        fd.set(key, value);
      }
      void fetcher.submit(fd, { method: 'post' });
    },
    [csrfToken, fetcher]
  );

  return {
    data: fetcher.data as T | undefined,
    state: fetcher.state,
    submitIntent,
  };
}
