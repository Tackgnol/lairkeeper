import { cycleStepKeyAt } from '@wo/contracts';
import { useTranslation } from 'react-i18next';
import { Form } from 'react-router';
import { useGrimoireMoment } from '../../../lib/grimoire';
import { CsrfInput } from '../../atoms/CsrfInput/CsrfInput';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { GmOnly } from '../../organisms/GmOnly/GmOnly';
import { ShowTableToggle } from '../../organisms/ShowTableToggle/ShowTableToggle';
import { DesktopShell } from '../../templates/DesktopShell/DesktopShell';
import type { InvasionIdlePageProps } from './InvasionIdlePage.models';
import './InvasionIdlePage.styles.css';

/** Idle state for /invasion when no invasion is underway, letting the GM launch a hunting party. */
export function InvasionIdlePage({ layout }: InvasionIdlePageProps) {
  const { t } = useTranslation();

  useGrimoireMoment({
    screen: 'invasion',
    step: cycleStepKeyAt(layout.currentCycleStep),
    values: { tier: layout.dungeonTier },
  });

  return (
    <DesktopShell
      campaignId={layout.campaignId}
      campaignName={layout.campaignName}
      railSubtitle={t('invasion.title')}
      currentPath={`/c/${layout.campaignId}/invasion`}
      firstCharacterId={layout.firstCharacterId}
    >
      <header className="wo-inv-idle__head">
        <div>
          <h1>{t('invasion.title')}</h1>
          <p className="wo-subtitle">{t('invasion.noneUnderway')}</p>
        </div>

        <div className="wo-inv-idle__actions">
          <ShowTableToggle />
          <GmOnly>
            <Form method="post">
              <CsrfInput />
              <input type="hidden" name="intent" value="start" />
              <InkButton type="submit" variant="primary">
                {t('invasion.startHuntingParty')}
              </InkButton>
            </Form>
          </GmOnly>
        </div>
      </header>
    </DesktopShell>
  );
}
