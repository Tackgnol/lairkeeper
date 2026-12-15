import { isRouteErrorResponse, Link } from 'react-router';
import type { RootErrorBoundaryProps } from './RootErrorBoundary.models';
import './RootErrorBoundary.styles.css';

/** Root parchment error boundary displaying status codes cleanly without leaking secrets. */
export function RootErrorBoundary({ error }: RootErrorBoundaryProps) {
  const heading = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText || 'Error'}`
    : 'Something went wrong in the dungeon';
  const detail = isRouteErrorResponse(error)
    ? typeof error.data === 'string'
      ? error.data
      : 'The requested chamber could not be found.'
    : error instanceof Error
      ? error.message
      : 'Unexpected error';

  return (
    <main className="wo-sheet wo-error-page">
      <h1>{heading}</h1>
      <p className="wo-subtitle">{detail}</p>
      <Link to="/">Return to Lairkeeper</Link>
    </main>
  );
}
