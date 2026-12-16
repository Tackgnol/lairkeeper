import { Button } from 'react-aria-components';
import { useTranslation } from 'react-i18next';
import { Icon } from '../../atoms/Icon/Icon';
import { WriteInLine } from '../../atoms/WriteInLine/WriteInLine';
import type { GrimoireSearchProps } from './GrimoireSearch.models';
import './GrimoireSearch.styles.css';

/** Write-in search box and results list for the Grimoire. */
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
      <div className="wo-grim-search__field">
        <WriteInLine
          type="search"
          name="grimoire-search"
          aria-label={t('searchLabel')}
          placeholder={t('searchPlaceholder')}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          seedKey="grimoire-search-input"
          className="wo-grim-search__input"
        />
        {hasQuery ? (
          <Button
            type="button"
            className="wo-grim-search__clear"
            aria-label={t('clearSearch')}
            onPress={() => onQueryChange('')}
          >
            <Icon name="x-mark" size="md" />
          </Button>
        ) : null}
      </div>

      {hasQuery ? (
        results.length > 0 ? (
          <ul className="wo-grim-search__results">
            {results.map((item) => (
              <li key={item.key} className="wo-grim-search__item">
                <Button
                  type="button"
                  className="wo-grim-search__result-btn"
                  onPress={() => onSelectEntry(item.key)}
                >
                  <span className="wo-grim-search__result-title">{item.title}</span>
                  <span className="wo-grim-search__result-crumb">{item.crumb.join(' › ')}</span>
                </Button>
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
