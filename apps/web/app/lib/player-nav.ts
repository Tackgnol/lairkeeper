import type { CampaignLayoutContextData } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';

export interface PlayerNavItem {
  href: string;
  label: string;
  /** Substring of the current path that marks this item active. */
  match: string;
  /** Token art shown beside the label in the Rail. */
  icon: string;
  urgent: boolean;
}

export type PlayerNavLayout = Pick<
  CampaignLayoutContextData,
  | 'campaignId'
  | 'currentCycleStep'
  | 'playersVoteOnRaids'
  | 'hasActiveInvasion'
  | 'pendingDutyRequestId'
>;

/** Player navigation (sheet, current phase, dungeon, cycle) shared by the bottom tabs and the Rail (WO-075). */
export function buildPlayerNavItems(
  layout: PlayerNavLayout,
  t: (key: string) => string
): PlayerNavItem[] {
  const base = `/c/${layout.campaignId}`;

  let phase: PlayerNavItem = {
    href: `${base}/downtime`,
    label: t('nav.downtime'),
    match: '/downtime',
    icon: 'nav-cycle.png',
    urgent: false,
  };
  if (layout.pendingDutyRequestId) {
    phase = {
      href: `${base}/duty/${layout.pendingDutyRequestId}`,
      label: t('nav.invasion'),
      match: '/duty/',
      icon: 'nav-dungeon.png',
      urgent: true,
    };
  } else if (layout.hasActiveInvasion) {
    phase = {
      href: `${base}/invasion`,
      label: t('nav.invasion'),
      match: '/invasion',
      icon: 'nav-dungeon.png',
      urgent: false,
    };
  } else if (
    layout.currentCycleStep >= 6 &&
    layout.currentCycleStep <= 8 &&
    layout.playersVoteOnRaids
  ) {
    phase = {
      href: `${base}/raid/vote`,
      label: t('nav.raids'),
      match: '/raid/vote',
      icon: 'nav-raids.png',
      urgent: false,
    };
  }

  return [
    {
      href: `${base}/me`,
      label: t('nav.mySheet'),
      match: '/me',
      icon: 'nav-characters.png',
      urgent: false,
    },
    phase,
    {
      href: `${base}/dungeon`,
      label: t('nav.dungeon'),
      match: '/dungeon',
      icon: 'nav-dungeon.png',
      urgent: false,
    },
    {
      href: `${base}/cycle`,
      label: t('nav.cycle'),
      match: '/cycle',
      icon: 'nav-cycle.png',
      urgent: false,
    },
  ];
}
