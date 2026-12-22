import { isRouteErrorResponse } from 'react-router';

/** Pick the heading and detail for an unexpected error, falling back to the translated text. */
export function describeRootError(error: unknown, fallbackHeading: string, fallbackDetail: string) {
  if (isRouteErrorResponse(error)) {
    return {
      heading: `${error.status} ${error.statusText || fallbackHeading}`,
      detail: typeof error.data === 'string' ? error.data : fallbackDetail,
    };
  }
  return {
    heading: fallbackHeading,
    detail: error instanceof Error ? error.message : fallbackDetail,
  };
}
