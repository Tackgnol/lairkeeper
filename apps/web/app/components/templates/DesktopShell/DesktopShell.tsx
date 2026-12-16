import { ROLE } from '@wo/contracts';
import { useTranslation } from 'react-i18next';
import {
  buildGrimoireNavigation,
  resolveGrimoireBodyState,
  resolveRelatedItems,
  useGrimoire,
} from '../../../lib/grimoire';
import { useViewMode } from '../../../lib/view-mode';
import { GrimoireLoadError } from '../../molecules/GrimoireLoadError/GrimoireLoadError';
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
  const { t } = useTranslation('grimoire');
  const { effectiveMode } = useViewMode();
  const grimoire = useGrimoire();
  const bodyState = resolveGrimoireBodyState(grimoire);
  const relatedItems = resolveRelatedItems(grimoire.entry, grimoire.index, grimoire.role);
  const navigation = buildGrimoireNavigation(grimoire);

  return (
    <div className="wo-desktop-shell wo-sheet">
      {effectiveMode !== ROLE.Table ? (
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
          {bodyState === 'error' ? <GrimoireLoadError onRetry={grimoire.retryLoad} /> : null}
          {bodyState === 'loading' ? <p className="wo-subtitle">{t('opening')}</p> : null}
          {bodyState === 'entry' && grimoire.entry ? (
            <GrimoireEntryView
              entry={grimoire.entry}
              role={grimoire.role}
              values={grimoire.momentValues}
              relatedItems={relatedItems}
              navigation={navigation}
              titleRef={grimoire.titleRef}
              onSelectRelated={(key) => grimoire.show(key, 'info')}
            />
          ) : null}
        </GrimoirePanel>
      ) : null}
    </div>
  );
}
