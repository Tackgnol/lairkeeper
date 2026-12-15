import { useTranslation } from 'react-i18next';
import type { BlowbackReviewTableProps } from './BlowbackReviewTable.models';
import './BlowbackReviewTable.styles.css';

/** Blowback review rubric displaying the plan's criterion and 1d/2d/3d consequences. */
export function BlowbackReviewTable({ criterion, review }: BlowbackReviewTableProps) {
  const { t } = useTranslation();

  return (
    <section>
      <h3>{t('raid.atBlowback')}</h3>
      <p className="wo-subtitle">{criterion}</p>
      <table className="wo-table">
        <tbody>
          <tr>
            <td className="wo-blowback-table__1d">1d</td>
            <td>{review['1d']}</td>
          </tr>
          <tr>
            <td>2d</td>
            <td>{review['2d']}</td>
          </tr>
          <tr>
            <td className="wo-blowback-table__3d">3d</td>
            <td>{review['3d']}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
