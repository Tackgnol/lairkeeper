import type { CampaignLayoutContextData } from './campaign-layout';

export interface NavItem {
  href: string;
  label: string;
  /** Substring of the current path that marks this item active; omit for links that are never "current". */
  match?: string;
  /** Token art shown beside the label in the Rail. */
  icon?: string;
  urgent?: boolean;
}

export interface CampaignNav {
  /** Primary links: the Rail's chapter list and, for players, the bottom tabs. */
  items: NavItem[];
  /** Secondary links in the Rail footer. */
  footer: NavItem[];
}

type Translate = (key: string) => string;

/** GM navigation: the six chapters plus setup, fallout and invasion in the footer (WO-053). */
export function buildGmNav(layout: CampaignLayoutContextData, t: Translate): CampaignNav {
  const base = `/c/${layout.campaignId}`;
  const characterHref = layout.firstCharacterId
    ? `${base}/characters/${layout.firstCharacterId}`
    : `${base}/me`;

  return {
    items: [
      { href: `${base}/cycle`, label: t('nav.cycle'), icon: 'nav-cycle.png', match: '/cycle' },
      {
        href: `${base}/dungeon`,
        label: t('nav.dungeon'),
        icon: 'nav-dungeon.png',
        match: '/dungeon',
      },
      {
        href: characterHref,
        label: t('nav.characters'),
        icon: 'nav-characters.png',
        match: '/characters',
      },
      { href: `${base}/raid`, label: t('nav.raids'), icon: 'nav-raids.png', match: '/raid' },
      {
        href: `${base}/factions`,
        label: t('nav.factions'),
        icon: 'nav-factions.png',
        match: '/factions',
      },
      { href: `${base}/gm`, label: t('nav.gm'), icon: 'nav-gm.png', match: '/gm' },
    ],
    footer: [
      { href: `${base}/setup`, label: t('nav.setup') },
      {
        href: `${base}/fallout`,
        label: `${t('fallout.calamityTab')} / ${t('fallout.blowbackTab')}`,
      },
      { href: `${base}/invasion`, label: t('nav.invasion') },
      { href: '/about', label: t('nav.about') },
    ],
  };
}

/** Player navigation (sheet, current phase, dungeon, cycle), identical in the Rail and the bottom tabs (WO-075). */
export function buildPlayerNav(layout: CampaignLayoutContextData, t: Translate): CampaignNav {
  const base = `/c/${layout.campaignId}`;

  let phase: NavItem = {
    href: `${base}/downtime`,
    label: t('nav.downtime'),
    match: '/downtime',
    icon: 'nav-cycle.png',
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
    };
  }

  return {
    items: [
      { href: `${base}/me`, label: t('nav.mySheet'), match: '/me', icon: 'nav-characters.png' },
      phase,
      {
        href: `${base}/dungeon`,
        label: t('nav.dungeon'),
        match: '/dungeon',
        icon: 'nav-dungeon.png',
      },
      { href: `${base}/cycle`, label: t('nav.cycle'), match: '/cycle', icon: 'nav-cycle.png' },
    ],
    footer: [{ href: '/about', label: t('nav.about') }],
  };
}
