import { useTranslation } from 'react-i18next';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { SearchBox } from '../../molecules/SearchBox/SearchBox';
import type { GrimoireSearchProps } from './GrimoireSearch.models';
import './GrimoireSearch.styles.css';

/** Grimoire search bar (reusing SearchBox) and results list. */
export function GrimoireSearch({
  query,
  results,
  onQueryChange,
  onSelectEntry,
}: GrimoireSearchProps) {
  const { t } = useTranslation('grimoire');
  const hasQuery = query.trim().length > 0;

  return (
    <div className="wo-grim-search">
      <SearchBox
        name="grimoire-search"
        value={query}
        label={t('searchLabel')}
        placeholder={t('searchPlaceholder')}
        clearLabel={t('clearSearch')}
        seedKey="grimoire-search-input"
        onChange={onQueryChange}
      />

      {hasQuery ? (
        results.length > 0 ? (
          <ul className="wo-grim-search__results">
            {results.map((item) => (
              <li key={item.key} className="wo-grim-search__item">
                <InkButton
                  variant="ghost"
                  className="wo-grim-search__result-btn"
                  onPress={() => onSelectEntry(item.key)}
                >
                  <span className="wo-grim-search__result-body">
                    <span className="wo-grim-search__result-title">{item.title}</span>
                    <span className="wo-grim-search__result-crumb">{item.crumb.join(' › ')}</span>
                  </span>
                </InkButton>
              </li>
            ))}
          </ul>
        ) : (
          <p className="wo-grim-search__empty">{t('noMatches')}</p>
        )
      ) : null}
    </div>
  );
}
