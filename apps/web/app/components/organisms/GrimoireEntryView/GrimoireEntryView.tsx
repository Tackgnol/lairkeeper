import { ROLE } from '@wo/contracts';
import { renderLines } from '@wo/grimoire';
import { useTranslation } from 'react-i18next';
import { GrimoireSectionLabel } from '../../atoms/GrimoireSectionLabel/GrimoireSectionLabel';
import { GmNote } from '../../molecules/GmNote/GmNote';
import { GrimoireEntryNav } from '../../molecules/GrimoireEntryNav/GrimoireEntryNav';
import { RelatedLinks } from '../../molecules/RelatedLinks/RelatedLinks';
import { RuleQuote } from '../../molecules/RuleQuote/RuleQuote';
import { RuleQuoteList } from '../../molecules/RuleQuoteList/RuleQuoteList';
import { RuleQuoteTable } from '../../molecules/RuleQuoteTable/RuleQuoteTable';
import type { GrimoireEntryViewProps } from './GrimoireEntryView.models';
import './GrimoireEntryView.styles.css';

/** Displays a single Grimoire entry with role-safe Now lines, CC0 rule quote, GM-only note, and related links. */
export function GrimoireEntryView({
  entry,
  role,
  values,
  relatedItems = [],
  navigation,
  titleRef,
  onSelectRelated,
}: GrimoireEntryViewProps) {
  const { t } = useTranslation('grimoire');
  const nowLines = renderLines(entry, role, values);
  const gmText = role === ROLE.Gm ? entry.gm : undefined;
  const ruleList = entry.rule.list;

  return (
    <article className="wo-grim-entry">
      {navigation ? (
        <GrimoireEntryNav
          onBack={navigation.onBack}
          onBackToNow={navigation.onBackToNow}
        />
      ) : null}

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
          source={entry.rule.source}
          seedKey={`rule-quote:${entry.key}`}
        >
          {ruleList && ruleList.length > 0 ? <RuleQuoteList items={ruleList} /> : null}
          {entry.rule.table ? <RuleQuoteTable table={entry.rule.table} /> : null}
        </RuleQuote>
      </section>

      {gmText ? <GmNote text={gmText} seedKey={`gm-note:${entry.key}`} /> : null}

      {relatedItems.length > 0 && onSelectRelated ? (
        <section className="wo-grim-entry__section">
          <GrimoireSectionLabel>{t('related')}</GrimoireSectionLabel>
          <RelatedLinks items={relatedItems} onSelect={onSelectRelated} />
        </section>
      ) : null}
    </article>
  );
}
