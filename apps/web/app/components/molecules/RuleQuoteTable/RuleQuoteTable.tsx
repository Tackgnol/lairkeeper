import type { RuleQuoteTableProps } from './RuleQuoteTable.models';
import './RuleQuoteTable.styles.css';

/** Accessible caption-and-row-header table displaying quoted CC0 dice or review tables. */
export function RuleQuoteTable({ table }: RuleQuoteTableProps) {
  return (
    <table className="wo-rule-quote-table">
      <caption className="wo-rule-quote-table__caption">{table.caption}</caption>
      <tbody>
        {table.rows.map((row) => (
          <tr key={`${row.label}-${row.text}`}>
            <th scope="row">{row.label}</th>
            <td>{row.text}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
