import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { AboutPageProps } from './AboutPage.models';
import './AboutPage.styles.css';

/** About and licensing attribution page rendering LICENSES.md (WO-050). */
export function AboutPage({ licensesMarkdown }: AboutPageProps) {
  const { t } = useTranslation();

  return (
    <div className="wo-sheet">
      <main className="wo-about">
        <h1>{t('nav.about')}</h1>
        <p className="wo-subtitle">{t('tagline')}</p>
        <div className="wo-about__doc">{licensesMarkdown}</div>
        <Link to="/">← {t('appName')}</Link>
      </main>
    </div>
  );
}
