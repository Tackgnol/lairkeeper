import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { isRouteErrorResponse, Link } from 'react-router';
import { restorePreferredLanguage } from '~/i18n/config';
import type { RootErrorBoundaryProps } from './RootErrorBoundary.models';
import { describeRootError } from './RootErrorBoundary.utils';
import './RootErrorBoundary.styles.css';

/** Root parchment error boundary displaying status codes cleanly without leaking secrets. */
export function RootErrorBoundary({ error }: RootErrorBoundaryProps) {
  const { t } = useTranslation();

  // The boundary replaces App, which restores the language on every other screen.
  useEffect(() => {
    restorePreferredLanguage();
  }, []);

  const { heading, detail } =
    isRouteErrorResponse(error) && error.status === 404
      ? { heading: t('errorPage.notFound'), detail: t('errorPage.notFoundDetail') }
      : describeRootError(error, t('errorPage.unexpected'), t('errorPage.unexpectedDetail'));

  return (
    <main className="wo-sheet wo-error-page">
      <h1>{heading}</h1>
      <p className="wo-subtitle">{detail}</p>
      <Link to="/">{t('errorPage.home')}</Link>
    </main>
  );
}
