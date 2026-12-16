import { clsx } from 'clsx';
import { useMemo } from 'react';
import { resolveRelatedItems, useGrimoire } from '../../../lib/grimoire';
import { GrimoireEntryView } from '../../organisms/GrimoireEntryView/GrimoireEntryView';
import { GrimoireSearch } from '../../organisms/GrimoireSearch/GrimoireSearch';
import { GrimoireSheet } from '../../organisms/GrimoireSheet/GrimoireSheet';
import { GrimoireTrigger } from '../../organisms/GrimoireTrigger/GrimoireTrigger';
import type { PhoneShellProps } from './PhoneShell.models';
import './PhoneShell.styles.css';

/** Mobile-first parchment shell with right-aligned Grimoire trigger and modal bottom sheet. */
export function PhoneShell({ header, footer, bottomNav, wide = false, children }: PhoneShellProps) {
  const grimoire = useGrimoire();
  const hasSearchQuery = grimoire.query.trim().length > 0;

  const relatedItems = useMemo(
    () => resolveRelatedItems(grimoire.entry, grimoire.index, grimoire.role),
    [grimoire.entry, grimoire.index, grimoire.role]
  );

  return (
    <div className={clsx('wo-phone-shell', 'wo-sheet', wide && 'wo-phone-shell--wide')}>
      <header className="wo-phone-shell__header wo-rail-surface">
        <div className="wo-phone-shell__header-body">{header}</div>
        <GrimoireTrigger variant="phone" />
      </header>
      <main className="wo-phone-shell__main">{children}</main>
      {footer ? (
        <div
          className={clsx(
            'wo-phone-shell__footer',
            Boolean(bottomNav) && 'wo-phone-shell__footer--above-nav'
          )}
        >
          {footer}
        </div>
      ) : null}
      {bottomNav}

      <GrimoireSheet
        id={grimoire.panelId}
        isOpen={grimoire.sheetOpen}
        onOpenChange={(next) => {
          if (!next) {
            grimoire.close();
          }
        }}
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
      </GrimoireSheet>
    </div>
  );
}
