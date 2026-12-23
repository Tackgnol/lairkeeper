import { useCallback, useEffect } from 'react';
import { useFetcher } from 'react-router';
import { useCsrfToken } from './csrf';
import { asActionError, useIntentError } from './intent-error';

export interface IntentSubmitResult<T> {
  readonly data: T | undefined;
  readonly state: 'idle' | 'submitting' | 'loading';
  /** Fields still being saved, for showing them before the server answers. */
  readonly submitted: FormData | undefined;
  readonly submitIntent: (fields: Record<string, string>) => void;
}

/** Submit intent-based POST actions with the CSRF token, reporting refusals to the campaign shell. */
export function useIntentSubmit<T = unknown>(): IntentSubmitResult<T> {
  const csrfToken = useCsrfToken();
  const fetcher = useFetcher<T>();
  const { report } = useIntentError();

  useEffect(() => {
    report(fetcher.state === 'idle' ? asActionError(fetcher.data) : null);
    return () => report(null);
  }, [fetcher.state, fetcher.data, report]);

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
    submitted: fetcher.formData,
    submitIntent,
  };
}
