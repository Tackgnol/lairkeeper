import { useTranslation } from 'react-i18next';
import { useInkSeed } from '../../../lib/ink/ink';
import type { RuleQuoteProps } from './RuleQuote.models';
import { buildRuleQuoteDivider } from './RuleQuote.utils';
import './RuleQuote.styles.css';

/** Quoted CC0 rulebook passage with a hand-drawn rule above and its source page below. */
export function RuleQuote({ quote, source, seedKey, children }: RuleQuoteProps) {
  const { t } = useTranslation('grimoire');
  const seed = useInkSeed(seedKey);
  const dividerPaths = buildRuleQuoteDivider(seed);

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

      {children}

      <p className="wo-rule-quote__source">
        {t('sourceLabel', { doc: source.doc, page: source.page })}
      </p>
    </div>
  );
}
