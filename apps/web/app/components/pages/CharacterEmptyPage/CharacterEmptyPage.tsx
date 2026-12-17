import { cycleStepKeyAt } from '@wo/rules';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useGrimoireMoment } from '../../../lib/grimoire';
import { AppShell } from '../../templates/AppShell/AppShell';
import type { CharacterEmptyPageProps } from './CharacterEmptyPage.models';
import './CharacterEmptyPage.styles.css';

/** Empty-state page shown when a player visits /me before building a Wicked One. */
export function CharacterEmptyPage({ layout }: CharacterEmptyPageProps) {
  const { t } = useTranslation();

  useGrimoireMoment({
    screen: 'my-sheet',
    step: cycleStepKeyAt(layout.currentCycleStep),
  });

  return (
    <AppShell
      layout={layout}
      currentPath={`/c/${layout.campaignId}/me`}
      measure="narrow"
      header={<h1 className="wo-char-empty__title">{t('nav.mySheet')}</h1>}
    >
      <p>{t('character.noCharacterYet', { campaign: layout.campaignName })}</p>
      <Link to={`/c/${layout.campaignId}/build`} className="wo-btn wo-btn--primary">
        {t('build.title')}
      </Link>
    </AppShell>
  );
}
