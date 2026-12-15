import { useTranslation } from 'react-i18next';
import type { DemoLauncherProps } from './DemoLauncher.models';
import './DemoLauncher.styles.css';

interface DemoPersonaLink {
  userId: string;
  path: (campaignId: string) => string;
  labelKey: string;
  primary?: boolean;
}

const DEMO_PERSONAS: readonly DemoPersonaLink[] = [
  { userId: 'demo-gm-user', path: (id) => `/c/${id}/cycle`, labelKey: 'home.demoGm', primary: true },
  { userId: 'demo-player-grizzik', path: (id) => `/c/${id}/me`, labelKey: 'home.demoGrizzik' },
  { userId: 'demo-player-skarra', path: (id) => `/c/${id}/me`, labelKey: 'home.demoSkarra' },
  { userId: 'demo-player-vex', path: (id) => `/c/${id}/raid/vote`, labelKey: 'home.demoVex' },
];

/** Development-only demo campaign persona switcher (never mounted in production). */
export function DemoLauncher({ campaign }: DemoLauncherProps) {
  const { t } = useTranslation();

  return (
    <section className="wo-demo-launcher">
      <h2>{t('home.openDemo')}</h2>
      {campaign ? (
        <>
          <p>{t('home.demoPrompt', { name: campaign.name, code: campaign.joinCode })}</p>
          <div className="wo-demo-launcher__personas">
            {DEMO_PERSONAS.map((persona) => (
              <a
                key={persona.userId}
                href={`/api/dev/persona?userId=${persona.userId}&redirect=${persona.path(campaign.id)}`}
                className={persona.primary ? 'wo-btn wo-btn--primary' : 'wo-btn wo-btn--secondary'}
              >
                {t(persona.labelKey)}
              </a>
            ))}
          </div>
        </>
      ) : (
        <p>{t('home.demoSeedHint')}</p>
      )}
    </section>
  );
}
