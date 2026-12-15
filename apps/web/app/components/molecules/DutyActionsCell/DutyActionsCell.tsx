import { useTranslation } from 'react-i18next';
import { InkButton } from '../../atoms/InkButton/InkButton';
import type { DutyActionsCellProps } from './DutyActionsCell.models';
import './DutyActionsCell.styles.css';

/** Table cell molecule providing GM Ask-to-roll and direct Roll actions for a room defense. */
export function DutyActionsCell({
  pool,
  canAskPlayer,
  onRequestDuty,
  onGmRollDuty,
}: DutyActionsCellProps) {
  const { t } = useTranslation();

  return (
    <div className="wo-duty-actions">
      {canAskPlayer ? (
        <InkButton variant="secondary" onPress={onRequestDuty}>
          {t('invasion.askToRoll')}
        </InkButton>
      ) : null}
      <InkButton variant="primary" onPress={onGmRollDuty}>
        {t('invasion.gmRoll', { pool })}
      </InkButton>
    </div>
  );
}
