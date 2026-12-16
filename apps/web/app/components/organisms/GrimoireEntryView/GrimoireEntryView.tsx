import { ROLE } from '@wo/contracts';
import { renderLines } from '@wo/grimoire';
import { useTranslation } from 'react-i18next';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { GmNote } from '../../molecules/GmNote/GmNote';
import { GrimoireEntryNav } from '../../molecules/GrimoireEntryNav/GrimoireEntryNav';
import { GrimoireSectionLabel } from '../../molecules/GrimoireSectionLabel/GrimoireSectionLabel';
import { RelatedLinks } from '../../molecules/RelatedLinks/RelatedLinks';
import { RuleQuote } from '../../molecules/RuleQuote/RuleQuote';
import type { GrimoireEntryViewProps } from './GrimoireEntryView.models';
import './GrimoireEntryView.styles.css';

/** Displays a single Grimoire entry with role-safe Now lines, CC0 rule quote, GM-only note, and related links. */
export function GrimoireEntryView({
  entry,
  role,
  lines,
  values,
  relatedItems = [],
  loading = false,
  loadError = false,
  onRetry,
  isPinnedEntry = false,
  canGoBack = false,
  titleRef,
  onSelectRelated,
  onBack,
  onBackToNow,
}: GrimoireEntryViewProps) {
  const { t } = useTranslation('grimoire');

  if (loadError) {
    return (
      <div role="alert" className="wo-grim-entry__error">
        <p>{t('loadError')}</p>
        {onRetry ? (
          <InkButton variant="secondary" seedKey="grimoire-retry" onPress={onRetry}>
            {t('retry')}
          </InkButton>
        ) : null}
      </div>
    );
  }

  if (loading || !entry) {
    return (
      <div className="wo-grim-entry">
        <p className="wo-grim-entry__loading">{t('opening')}</p>
      </div>
    );
  }

  const nowLines = lines ?? renderLines(entry, role, values ?? {});
  const gmText = role === ROLE.Gm ? entry.gm : undefined;
  const hasRelated = relatedItems.length > 0 && Boolean(onSelectRelated);

  return (
    <article className="wo-grim-entry">
      <GrimoireEntryNav
        visible={isPinnedEntry}
        canGoBack={canGoBack}
        onBack={onBack}
        onBackToNow={onBackToNow}
      />

      <header className="wo-grim-entry__header">
        <p className="wo-grim-entry__crumb">{entry.crumb.join(' › ')}</p>
        <h2 ref={titleRef} tabIndex={-1} className="wo-grim-entry__title">
          {entry.title}
        </h2>
        {entry.untranslated ? (
          <p className="wo-grim-entry__untranslated">{t('notTranslated')}</p>
        ) : null}
      </header>

      {nowLines.length > 0 ? (
        <section className="wo-grim-entry__section">
          <GrimoireSectionLabel>{t('now')}</GrimoireSectionLabel>
          <ul className="wo-grim-entry__now-list">
            {nowLines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="wo-grim-entry__section">
        <GrimoireSectionLabel>{t('rule')}</GrimoireSectionLabel>
        <RuleQuote
          quote={entry.rule.quote}
          list={entry.rule.list}
          table={entry.rule.table}
          source={entry.rule.source}
          seedKey={`rule-quote:${entry.key}`}
        />
      </section>

      {gmText ? <GmNote text={gmText} seedKey={`gm-note:${entry.key}`} /> : null}

      {hasRelated && onSelectRelated ? (
        <section className="wo-grim-entry__section">
          <GrimoireSectionLabel>{t('related')}</GrimoireSectionLabel>
          <RelatedLinks items={relatedItems} onSelect={onSelectRelated} />
        </section>
      ) : null}
    </article>
  );
}
