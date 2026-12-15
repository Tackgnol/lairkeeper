import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { Die } from '../../atoms/Die/Die';
import type { DiceFacesProps } from './DiceFaces.models';
import { buildDieEntries } from './DiceFaces.utils';
import './DiceFaces.styles.css';

/** Display rolled dice with kept die on blood splatter and numeric readout (no outcome prose). */
export function DiceFaces({ result, dieSize = 'md', className }: DiceFacesProps) {
  const { t } = useTranslation();
  const entries = buildDieEntries(result);

  return (
    <div className={clsx('wo-dice-faces', className)} aria-live="polite">
      <div className="wo-dice-faces__row">
        {entries.map((entry) => (
          <Die
            key={entry.uid}
            value={entry.value}
            size={dieSize}
            kept={entry.isKept}
            faded={!entry.isKept}
          />
        ))}
      </div>
      <p className="wo-dice-faces__readout">
        {t('actions.kept', { value: result.kept })}
        {result.twoSixes ? (
          <span className="wo-dice-faces__crit"> · {t('actions.twoSixes')}</span>
        ) : null}
      </p>
    </div>
  );
}
