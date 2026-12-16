import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import {
  buildGrimoireNavigation,
  resolveGrimoireBodyState,
  resolveRelatedItems,
  useGrimoire,
} from '../../../lib/grimoire';
import { GrimoireLoadError } from '../../molecules/GrimoireLoadError/GrimoireLoadError';
import { GrimoireEntryView } from '../../organisms/GrimoireEntryView/GrimoireEntryView';
import { GrimoireSearch } from '../../organisms/GrimoireSearch/GrimoireSearch';
import { GrimoireSheet } from '../../organisms/GrimoireSheet/GrimoireSheet';
import { GrimoireTrigger } from '../../organisms/GrimoireTrigger/GrimoireTrigger';
import type { PhoneShellProps } from './PhoneShell.models';
import './PhoneShell.styles.css';

/** Mobile-first parchment shell with right-aligned Grimoire trigger and modal bottom sheet. */
export function PhoneShell({ header, footer, bottomNav, wide = false, children }: PhoneShellProps) {
  const { t } = useTranslation('grimoire');
  const grimoire = useGrimoire();
  const bodyState = resolveGrimoireBodyState(grimoire);
  const relatedItems = resolveRelatedItems(grimoire.entry, grimoire.index, grimoire.role);
  const navigation = buildGrimoireNavigation(grimoire);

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
      </GrimoireSheet>
    </div>
  );
}
