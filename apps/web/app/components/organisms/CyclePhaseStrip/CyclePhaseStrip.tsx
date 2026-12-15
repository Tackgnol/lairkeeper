import { CYCLE_STEPS } from '@wo/rules';
import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import type { CyclePhaseStripProps } from './CyclePhaseStrip.models';
import './CyclePhaseStrip.styles.css';

const PHASE_KEYS = ['lurking', 'calamity', 'raiding', 'blowback'] as const;

/** 4-phase, 12-step Wicked Ones cycle tracker strip. */
export function CyclePhaseStrip({ currentCycleStep, currentPhaseOrder }: CyclePhaseStripProps) {
  const { t } = useTranslation();

  return (
    <section className="wo-cycle-strip" aria-label={t('cycle.trackerAria')}>
      {PHASE_KEYS.map((phaseKey, phaseIndex) => {
        const steps = CYCLE_STEPS.filter((s) => s.phase === phaseKey);
        const phaseActive = currentPhaseOrder === phaseIndex;
        return (
          <div key={phaseKey} className="wo-cycle-strip__phase">
            <div
              className={clsx(
                'wo-cycle-strip__phase-title',
                phaseActive && 'wo-cycle-strip__phase-title--active'
              )}
            >
              {t(`phases.${phaseKey}`)}
            </div>
            {steps.map((step) => {
              const isDone = step.index < currentCycleStep;
              const isCurrent = step.index === currentCycleStep;
              return (
                <div
                  key={step.stepKey}
                  className={clsx('wo-cycle-strip__step', {
                    'wo-cycle-strip__step--current': isCurrent,
                    'wo-cycle-strip__step--done': !isCurrent && isDone,
                  })}
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  <span
                    className={clsx('wo-cycle-strip__box', {
                      'wo-cycle-strip__box--current wo-splat': isCurrent,
                      'wo-cycle-strip__box--done': !isCurrent && isDone,
                    })}
                    aria-hidden="true"
                  />
                  <span>{t(`steps.${step.stepKey}`)}</span>
                </div>
              );
            })}
          </div>
        );
      })}
    </section>
  );
}
