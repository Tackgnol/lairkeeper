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

/** Live Grimoire search and entry body, shared by the side panel and the bottom sheet. */
export function GrimoireContents() {
  const { t } = useTranslation('grimoire');
  const grimoire = useGrimoire();
  const bodyState = resolveGrimoireBodyState(grimoire);
  const relatedItems = resolveRelatedItems(grimoire.entry, grimoire.index, grimoire.role);
  const navigation = buildGrimoireNavigation(grimoire);

  return (
    <>
      <GrimoireSearch
        query={grimoire.query}
        results={grimoire.results}
        onQueryChange={grimoire.setQuery}
        onSelectEntry={(key) => grimoire.show(key, 'info')}
      />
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
    </>
  );
}
