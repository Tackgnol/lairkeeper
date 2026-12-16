import { ROLE } from '@wo/contracts';
import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { useIsNarrow } from '../../../hooks/useIsNarrow';
import { useGrimoire } from '../../../lib/grimoire';
import { buildPlayerNavItems } from '../../../lib/player-nav';
import { useViewMode } from '../../../lib/view-mode';
import { GrimoirePanel } from '../../organisms/GrimoirePanel/GrimoirePanel';
import { GrimoireSheet } from '../../organisms/GrimoireSheet/GrimoireSheet';
import { GrimoireTrigger } from '../../organisms/GrimoireTrigger/GrimoireTrigger';
import { PlayerTabs } from '../../organisms/PlayerTabs/PlayerTabs';
import { Rail } from '../../organisms/Rail/Rail';
import { GrimoireContents } from '../GrimoireContents/GrimoireContents';
import type { AppShellProps } from './AppShell.models';
import './AppShell.styles.css';

/**
 * The one campaign shell for every role and viewport. The GM keeps the Rail everywhere; players get
 * the Rail on wide screens and bottom tabs on narrow ones, both with the same items. The Grimoire is a
 * side panel on wide screens and a modal bottom sheet on narrow ones.
 */
export function AppShell({
  layout,
  currentPath,
  railSubtitle,
  header,
  footer,
  measure,
  children,
}: AppShellProps) {
  const { t } = useTranslation();
  const { effectiveMode } = useViewMode();
  const narrow = useIsNarrow();
  const grimoire = useGrimoire();

  const isTable = effectiveMode === ROLE.Table;
  const isPlayer = effectiveMode === ROLE.Player;
  const playerItems = isPlayer ? buildPlayerNavItems(layout, t) : undefined;

  return (
    <div
      className={clsx(
        'wo-app-shell',
        'wo-sheet',
        measure && `wo-app-shell--${measure}`,
        playerItems && 'wo-app-shell--tabs'
      )}
    >
      {isTable ? null : (
        <Rail
          campaignId={layout.campaignId}
          campaignName={layout.campaignName}
          subtitle={railSubtitle}
          currentPath={currentPath}
          showGmLink={effectiveMode === ROLE.Gm}
          firstCharacterId={layout.firstCharacterId}
          playerItems={playerItems}
          className={playerItems ? 'wo-app-shell__rail--wide-only' : undefined}
        />
      )}

      <div className="wo-app-shell__column">
        {header ? (
          <header className="wo-app-shell__masthead wo-rail-surface">
            <div className="wo-app-shell__measure wo-app-shell__masthead-inner">
              <div className="wo-app-shell__masthead-body">{header}</div>
              <GrimoireTrigger variant="icon" />
            </div>
          </header>
        ) : (
          <div className="wo-app-shell__measure wo-app-shell__toolbar">
            <GrimoireTrigger variant="labelled" />
          </div>
        )}

        <main className="wo-app-shell__measure wo-app-shell__main">{children}</main>

        {footer ? (
          <div className="wo-app-shell__footer">
            <div className="wo-app-shell__measure">{footer}</div>
          </div>
        ) : null}

        {playerItems ? <PlayerTabs items={playerItems} currentPath={currentPath} /> : null}
      </div>

      {narrow ? (
        <GrimoireSheet
          id={grimoire.panelId}
          isOpen={grimoire.sheetOpen}
          onOpenChange={(next) => {
            if (!next) {
              grimoire.close();
            }
          }}
          entryKey={grimoire.entry?.key ?? null}
        >
          <GrimoireContents />
        </GrimoireSheet>
      ) : grimoire.open ? (
        <GrimoirePanel
          id={grimoire.panelId}
          pinned={grimoire.pinned}
          onPinnedChange={grimoire.setPinned}
          onClose={grimoire.close}
          entryKey={grimoire.entry?.key ?? null}
        >
          <GrimoireContents />
        </GrimoirePanel>
      ) : null}
    </div>
  );
}
