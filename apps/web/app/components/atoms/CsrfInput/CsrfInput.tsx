import { useCsrfToken } from '../../../lib/csrf';

/** Hidden CSRF input reading the request-scoped token from CsrfContext. */
export function CsrfInput() {
  const token = useCsrfToken();
  return <input type="hidden" name="_csrf" value={token} />;
}
