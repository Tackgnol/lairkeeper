import { useTranslation } from 'react-i18next';
import { Token } from '../../atoms/Token/Token';
import type { DutyDefenseCellProps } from './DutyDefenseCell.models';
import './DutyDefenseCell.styles.css';

/** Table cell molecule displaying a room defense token, description, and prior-use penalty note. */
export function DutyDefenseCell({
  tokenFile,
  kind,
  description,
  usedBefore,
}: DutyDefenseCellProps) {
  const { t } = useTranslation();

  return (
    <div className="wo-duty-defense">
      <Token file={tokenFile} alt={t(`dungeon.kinds.${kind}`)} size="md" />
      <div>
        <strong>{description}</strong>
        {usedBefore ? <div className="wo-subtitle">{t('invasion.usedBefore')}</div> : null}
      </div>
    </div>
  );
}
