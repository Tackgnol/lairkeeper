import { ROLE } from '@wo/contracts';
import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import type { CampaignLayoutContextData } from '../../../lib/campaign-layout';
import { buildGmNav, buildPlayerNav } from '../../../lib/campaign-nav';
import {
  buildGrimoireNavigation,
  resolveGrimoireBodyState,
  resolveRelatedItems,
  useGrimoire,
} from '../../../lib/grimoire';
import { useViewMode } from '../../../lib/view-mode';
import type { AppShellProps } from './AppShell.models';

/** Role-driven navigation and shell classes: GM Rail everywhere, player Rail on wide plus tabs on narrow, none for the table. */
export function useAppShellNav(
  layout: CampaignLayoutContextData,
  measure: AppShellProps['measure']
) {
  const { t } = useTranslation();
  const { effectiveMode } = useViewMode();
  const isPlayer = effectiveMode === ROLE.Player;

  return {
    showRail: effectiveMode !== ROLE.Table,
    isPlayer,
    nav: isPlayer ? buildPlayerNav(layout, t) : buildGmNav(layout, t),
    rootClassName: clsx(
      'wo-app-shell',
      'wo-sheet',
      measure && `wo-app-shell--${measure}`,
      isPlayer && 'wo-app-shell--tabs'
    ),
    railClassName: isPlayer ? 'wo-app-shell__wide-only' : undefined,
  };
}

/** Grimoire state plus the derived body state, related links and back navigation the surfaces render. */
export function useGrimoireView() {
  const grimoire = useGrimoire();
  return {
    grimoire,
    bodyState: resolveGrimoireBodyState(grimoire),
    relatedItems: resolveRelatedItems(grimoire.entry, grimoire.index, grimoire.role),
    navigation: buildGrimoireNavigation(grimoire),
  };
}
