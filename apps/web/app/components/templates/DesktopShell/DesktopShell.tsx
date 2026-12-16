import { ROLE } from '@wo/contracts';
import { useMemo } from 'react';
import { resolveRelatedItems, useGrimoire } from '../../../lib/grimoire';
import { useViewMode } from '../../../lib/view-mode';
import { GrimoireEntryView } from '../../organisms/GrimoireEntryView/GrimoireEntryView';
import { GrimoirePanel } from '../../organisms/GrimoirePanel/GrimoirePanel';
import { GrimoireSearch } from '../../organisms/GrimoireSearch/GrimoireSearch';
import { GrimoireTrigger } from '../../organisms/GrimoireTrigger/GrimoireTrigger';
import { Rail } from '../../organisms/Rail/Rail';
import type { DesktopShellProps } from './DesktopShell.models';
import './DesktopShell.styles.css';

/** Desktop parchment shell with charcoal rail (hidden in table mode) and optional Grimoire aside panel. */
export function DesktopShell({
  campaignId,
  campaignName,
  railSubtitle,
  currentPath,
  firstCharacterId,
  children,
}: DesktopShellProps) {
  const { effectiveMode } = useViewMode();
  const grimoire = useGrimoire();
  const showRail = effectiveMode !== ROLE.Table;
  const hasSearchQuery = grimoire.query.trim().length > 0;

  const relatedItems = useMemo(
    () => resolveRelatedItems(grimoire.entry, grimoire.index, grimoire.role),
    [grimoire.entry, grimoire.index, grimoire.role]
  );

  return (
    <div className="wo-desktop-shell wo-sheet">
      {showRail ? (
        <Rail
          campaignId={campaignId}
          campaignName={campaignName}
          subtitle={railSubtitle}
          currentPath={currentPath}
          showGmLink={effectiveMode === ROLE.Gm}
          firstCharacterId={firstCharacterId}
        />
      ) : null}
      <main className="wo-desktop-shell__main">
        <div className="wo-desktop-shell__toolbar">
          <GrimoireTrigger variant="desktop" />
        </div>
        {children}
      </main>
      {grimoire.open ? (
        <GrimoirePanel
          id={grimoire.panelId}
          pinned={grimoire.pinned}
          onPinnedChange={grimoire.setPinned}
          onClose={grimoire.close}
          entryKey={grimoire.entry?.key ?? null}
          search={
            <GrimoireSearch
              query={grimoire.query}
              results={grimoire.results}
              onQueryChange={grimoire.setQuery}
              onSelectEntry={(key) => grimoire.show(key, 'info')}
            />
          }
        >
          {hasSearchQuery ? null : (
            <GrimoireEntryView
              entry={grimoire.entry}
              role={grimoire.role}
              lines={grimoire.lines}
              relatedItems={relatedItems}
              loading={grimoire.loading}
              loadError={grimoire.loadError}
              onRetry={grimoire.retryLoad}
              isPinnedEntry={grimoire.pinnedKey !== null}
              canGoBack={grimoire.canGoBack}
              titleRef={grimoire.titleRef}
              onSelectRelated={(key) => grimoire.show(key, 'info')}
              onBack={grimoire.back}
              onBackToNow={grimoire.clearPinnedEntry}
            />
          )}
        </GrimoirePanel>
      ) : null}
    </div>
  );
}
