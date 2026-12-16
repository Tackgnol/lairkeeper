import { ROLL_MODE, type RollMode } from '@wo/contracts';
import { clsx } from 'clsx';
import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { TickBox } from '../../atoms/TickBox/TickBox';
import { DiceFaces } from '../../molecules/DiceFaces/DiceFaces';
import { InkTabs } from '../../molecules/InkTabs/InkTabs';
import type { RollPanelProps } from './RollPanel.models';
import {
  loadSavedRollMode,
  parseRollMode,
  saveRollMode,
  subscribeRollMode,
} from './RollPanel.utils';
import './RollPanel.styles.css';

const getServerRollMode = (): RollMode => ROLL_MODE.App;

/** Dual-mode roll panel ("Roll for me" vs "Tell me what to roll") with zero outcome words (WO-054). */
export function RollPanel({
  title,
  pool,
  poolInfoMark,
  formulaNote,
  formulaInfoMark,
  canSpendHeart = false,
  spendHeart = false,
  onSpendHeartChange,
  result = null,
  isSubmitting = false,
  onRoll,
  tableConfirmLabel,
  className,
}: RollPanelProps) {
  const { t } = useTranslation();
  const mode = useSyncExternalStore(subscribeRollMode, loadSavedRollMode, getServerRollMode);

  const handleModeChange = (nextId: string) => {
    saveRollMode(parseRollMode(nextId));
  };

  const effectivePool = Math.max(0, pool);
  const tableInstruction =
    effectivePool === 0
      ? t('actions.rollZero')
      : effectivePool === 1
        ? t('actions.rollOne')
        : t('actions.rollMany', { pool: effectivePool });

  return (
    <section className={clsx('wo-roll-panel', className)} aria-label={title}>
      <div className="wo-roll-panel__header">
        <h3>{title}</h3>
        <span className="wo-roll-panel__pool">
          {effectivePool}d{poolInfoMark}
        </span>
      </div>

      {formulaNote ? (
        <p className="wo-roll-panel__formula">
          {formulaNote}
          {formulaInfoMark}
        </p>
      ) : null}

      <InkTabs
        ariaLabel="Roll mode"
        selectedId={mode}
        onSelect={handleModeChange}
        tabs={[
          { id: ROLL_MODE.App, label: t('actions.rollForMe') },
          { id: ROLL_MODE.Table, label: t('actions.tellMeWhatToRoll') },
        ]}
      />

      {canSpendHeart && onSpendHeartChange ? (
        <TickBox
          label={t('actions.spendHeart')}
          isSelected={spendHeart}
          onChange={onSpendHeartChange}
        />
      ) : null}

      {mode === ROLL_MODE.Table ? (
        <>
          <p className="wo-roll-panel__instruction">{tableInstruction}</p>
          <InkButton
            variant="primary"
            isDisabled={isSubmitting}
            onPress={() => onRoll(ROLL_MODE.Table)}
            fullWidth
          >
            {tableConfirmLabel ?? t('actions.rolledIt')}
          </InkButton>
        </>
      ) : (
        <>
          {result ? <DiceFaces result={result} /> : null}
          <InkButton
            variant="primary"
            isDisabled={isSubmitting}
            onPress={() => onRoll(ROLL_MODE.App)}
            fullWidth
          >
            {t('actions.rollPool', { pool: effectivePool })}
          </InkButton>
        </>
      )}
    </section>
  );
}
