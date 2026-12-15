import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { PhoneTabsProps } from './PhoneTabs.models';
import './PhoneTabs.styles.css';

/** Four-tab bottom bar for player phones with dynamic phase tab and urgent duty priority (WO-075). */
export function PhoneTabs({
  campaignId,
  currentPath,
  currentCycleStep,
  playersVoteOnRaids,
  hasActiveInvasion,
  pendingDutyRequestId,
}: PhoneTabsProps) {
  const { t } = useTranslation();

  let phaseTab = { href: `/c/${campaignId}/downtime`, label: t('nav.downtime'), match: '/downtime', urgent: false };
  if (pendingDutyRequestId) {
    phaseTab = {
      href: `/c/${campaignId}/duty/${pendingDutyRequestId}`,
      label: t('nav.invasion'),
      match: '/duty/',
      urgent: true,
    };
  } else if (hasActiveInvasion) {
    phaseTab = {
      href: `/c/${campaignId}/invasion`,
      label: t('nav.invasion'),
      match: '/invasion',
      urgent: false,
    };
  } else if (currentCycleStep >= 6 && currentCycleStep <= 8 && playersVoteOnRaids) {
    phaseTab = {
      href: `/c/${campaignId}/raid/vote`,
      label: t('nav.raids'),
      match: '/raid/vote',
      urgent: false,
    };
  }

  const tabs = [
    { href: `/c/${campaignId}/me`, label: t('nav.mySheet'), match: '/me', urgent: false },
    phaseTab,
    { href: `/c/${campaignId}/dungeon`, label: t('nav.dungeon'), match: '/dungeon', urgent: false },
    { href: `/c/${campaignId}/cycle`, label: t('nav.cycle'), match: '/cycle', urgent: false },
  ];

  return (
    <nav className="wo-phone-tabs wo-rail-surface" aria-label="Player navigation">
      {tabs.map((tab) => {
        const active = currentPath.includes(tab.match);
        return (
          <Link
            key={tab.href}
            to={tab.href}
            aria-current={active ? 'page' : undefined}
            className={clsx('wo-phone-tabs__tab', {
              'wo-phone-tabs__tab--active': active,
              'wo-phone-tabs__tab--urgent': tab.urgent,
            })}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
