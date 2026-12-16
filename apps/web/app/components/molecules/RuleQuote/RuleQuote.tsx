import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useInkSeed } from '../../../lib/ink/ink';
import type { RuleQuoteProps } from './RuleQuote.models';
import { buildRuleQuoteDivider } from './RuleQuote.utils';
import './RuleQuote.styles.css';

/** Quoted CC0 rulebook passage with hand-drawn rule above, optional list/table, and source page. */
export function RuleQuote({ quote, list, table, source, seedKey }: RuleQuoteProps) {
  const { t } = useTranslation('grimoire');
  const seed = useInkSeed(seedKey);
  const dividerPaths = useMemo(() => buildRuleQuoteDivider(seed), [seed]);

  return (
    <div className="wo-rule-quote">
      <svg
        viewBox="0 0 360 8"
        preserveAspectRatio="none"
        className="wo-rule-quote__divider wo-ink-stretch"
        aria-hidden="true"
      >
        {dividerPaths.map((p, i) => (
          <path
            key={i}
            d={p.d}
            strokeWidth={p.strokeWidth}
            strokeDasharray={p.strokeDasharray}
            className={`wo-ink-stroke-${p.stroke} wo-ink-fill-${p.fill}`}
          />
        ))}
      </svg>

      <blockquote className="wo-rule-quote__blockquote">{quote}</blockquote>

      {list && list.length > 0 ? (
        <ul className="wo-rule-quote__list">
          {list.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}

      {table ? (
        <table className="wo-rule-quote__table">
          <caption className="wo-rule-quote__caption">{table.caption}</caption>
          <tbody>
            {table.rows.map((row) => (
              <tr key={`${row.label}-${row.text}`}>
                <th scope="row">{row.label}</th>
                <td>{row.text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}

      <p className="wo-rule-quote__source">
        {t('sourceLabel', { doc: source.doc, page: source.page })}
      </p>
    </div>
  );
}
