import { useIsNarrow } from '~/hooks/useIsNarrow';
import { GrimoireBody } from '@organisms/GrimoireBody/GrimoireBody';
import { GrimoireEntryView } from '@organisms/GrimoireEntryView/GrimoireEntryView';
import { GrimoirePanel } from '@organisms/GrimoirePanel/GrimoirePanel';
import { GrimoireSearch } from '@organisms/GrimoireSearch/GrimoireSearch';
import { GrimoireSheet } from '@organisms/GrimoireSheet/GrimoireSheet';
import { GrimoireTrigger } from '@organisms/GrimoireTrigger/GrimoireTrigger';
import { IntentErrorNotice } from '@organisms/IntentErrorNotice/IntentErrorNotice';
import { PlayerTabs } from '@organisms/PlayerTabs/PlayerTabs';
import { Rail } from '@organisms/Rail/Rail';
import { useAppShellNav, useGrimoireView } from './AppShell.hooks';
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
  const narrow = useIsNarrow();
  const { showRail, isPlayer, nav, rootClassName, railClassName } = useAppShellNav(layout, measure);
  const { grimoire, bodyState, relatedItems, navigation } = useGrimoireView();

  return (
    <div className={rootClassName}>
      {showRail ? (
        <Rail
          campaignName={layout.campaignName}
          subtitle={railSubtitle}
          currentPath={currentPath}
          items={nav.items}
          footerItems={nav.footer}
          className={railClassName}
        />
      ) : null}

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

        <main className="wo-app-shell__measure wo-app-shell__main">
          <IntentErrorNotice />
          {children}
        </main>

        {footer ? (
          <div className="wo-app-shell__footer">
            <div className="wo-app-shell__measure">{footer}</div>
          </div>
        ) : null}

        {isPlayer ? (
          <PlayerTabs
            items={nav.items}
            currentPath={currentPath}
            className="wo-app-shell__narrow-only"
          />
        ) : null}
      </div>

      {narrow ? (
        <GrimoireSheet
          id={grimoire.panelId}
          isOpen={grimoire.visible}
          onOpenChange={(next) => {
            if (!next) {
              grimoire.close();
            }
          }}
          entryKey={grimoire.entry?.key}
          search={
            <GrimoireSearch
              query={grimoire.query}
              results={grimoire.results}
              onQueryChange={grimoire.setQuery}
              onSelectEntry={(key) => grimoire.show(key, 'info')}
            />
          }
        >
          <GrimoireBody state={bodyState} onRetry={grimoire.retryLoad}>
            {grimoire.entry ? (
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
          </GrimoireBody>
        </GrimoireSheet>
      ) : grimoire.visible ? (
        <GrimoirePanel
          id={grimoire.panelId}
          pinned={grimoire.pinned}
          onPinnedChange={grimoire.setPinned}
          onClose={grimoire.close}
          entryKey={grimoire.entry?.key}
          search={
            <GrimoireSearch
              query={grimoire.query}
              results={grimoire.results}
              onQueryChange={grimoire.setQuery}
              onSelectEntry={(key) => grimoire.show(key, 'info')}
            />
          }
        >
          <GrimoireBody state={bodyState} onRetry={grimoire.retryLoad}>
            {grimoire.entry ? (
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
          </GrimoireBody>
        </GrimoirePanel>
      ) : null}
    </div>
  );
}
