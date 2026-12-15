import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { Portrait } from '../../atoms/Portrait/Portrait';
import { WriteInLine } from '../../atoms/WriteInLine/WriteInLine';
import { Field } from '../../molecules/Field/Field';
import { DemoLauncher } from '../../organisms/DemoLauncher/DemoLauncher';
import type { HomePageProps } from './HomePage.models';
import './HomePage.styles.css';

/** Landing page with join-by-code form, campaign directory link, and dev-only demo launcher. */
export function HomePage({ demoEnabled, demoCampaign, sessionUserId }: HomePageProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [joinCode, setJoinCode] = useState(() => (demoEnabled ? (demoCampaign?.joinCode ?? '') : ''));

  const handleJoinSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = joinCode.trim();
    if (cleaned) {
      void navigate(`/join/${encodeURIComponent(cleaned)}`);
    }
  };

  return (
    <div className="wo-sheet">
      <main className="wo-home">
        <header className="wo-home__hero">
          <div>
            <h1>{t('home.title')}</h1>
            <p className="wo-subtitle">{t('home.subtitle')}</p>
          </div>
          <Portrait file="pc-grizzik.png" alt={t('home.mascotAlt')} size="lg" shadow />
        </header>

        <div className="wo-home__grid">
          {demoEnabled ? <DemoLauncher campaign={demoCampaign} /> : null}

          <section className="wo-home__box">
            <h2>{t('home.joinByCode')}</h2>
            <form onSubmit={handleJoinSubmit} className="wo-home__actions">
              <Field id="home-join-code" label={t('home.joinCodeLabel')}>
                <WriteInLine
                  id="home-join-code"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  placeholder={t('home.joinCodePlaceholder')}
                  sizeVariant="heading"
                />
              </Field>
              <InkButton type="submit" variant="primary" fullWidth>
                {t('home.joinByCode')}
              </InkButton>
            </form>
          </section>
        </div>

        <div className="wo-home__actions">
          <Link to="/campaigns" className="wo-btn wo-btn--secondary">
            {t('home.campaigns')}
          </Link>
          {demoEnabled ? (
            <Link to="/dev/ui" className="wo-btn wo-btn--secondary">
              {t('home.uiGallery')}
            </Link>
          ) : null}
          <Link to="/about" className="wo-btn wo-btn--ghost">
            {t('nav.about')}
          </Link>
          {sessionUserId ? (
            <span className="wo-subtitle">{t('home.signedInAs', { userId: sessionUserId })}</span>
          ) : null}
        </div>
      </main>
    </div>
  );
}
