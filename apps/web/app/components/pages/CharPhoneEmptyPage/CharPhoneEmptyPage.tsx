import { cycleStepKeyAt } from '@wo/contracts';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useGrimoireMoment } from '../../../lib/grimoire';
import { PhoneTabs } from '../../organisms/PhoneTabs/PhoneTabs';
import { PhoneShell } from '../../templates/PhoneShell/PhoneShell';
import type { CharPhoneEmptyPageProps } from './CharPhoneEmptyPage.models';
import './CharPhoneEmptyPage.styles.css';

/** Empty-state phone page shown when a player visits /me before building a Wicked One. */
export function CharPhoneEmptyPage({ layout }: CharPhoneEmptyPageProps) {
  const { t } = useTranslation();

  useGrimoireMoment({
    screen: 'my-sheet',
    step: cycleStepKeyAt(layout.currentCycleStep),
  });

  return (
    <PhoneShell
      header={<h1 className="wo-charphone-empty__title">{t('nav.mySheet')}</h1>}
      bottomNav={
        <PhoneTabs
          campaignId={layout.campaignId}
          currentPath={`/c/${layout.campaignId}/me`}
          currentCycleStep={layout.currentCycleStep}
          playersVoteOnRaids={layout.playersVoteOnRaids}
          hasActiveInvasion={layout.hasActiveInvasion}
          pendingDutyRequestId={layout.pendingDutyRequestId}
        />
      }
    >
      <p>{t('character.noCharacterYet', { campaign: layout.campaignName })}</p>
      <Link to={`/c/${layout.campaignId}/build`} className="wo-btn wo-btn--primary">
        {t('build.title')}
      </Link>
    </PhoneShell>
  );
}
