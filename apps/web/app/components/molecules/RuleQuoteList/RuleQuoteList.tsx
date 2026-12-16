import type { RuleQuoteListProps } from './RuleQuoteList.models';
import './RuleQuoteList.styles.css';

/** Italic bulleted list of quoted CC0 rulebook items. */
export function RuleQuoteList({ items }: RuleQuoteListProps) {
  return (
    <ul className="wo-rule-quote-list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
