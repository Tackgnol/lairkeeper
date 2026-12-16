import { clsx } from 'clsx';
import { Button } from 'react-aria-components';
import { useTranslation } from 'react-i18next';
import { Portrait } from '../../atoms/Portrait/Portrait';
import type { RaidVotePlanGridProps } from './RaidVotePlanGrid.models';
import './RaidVotePlanGrid.styles.css';

/** 2-column mobile raid plan selector with voter portrait chips and selected plan hint. */
export function RaidVotePlanGrid({
  plans,
  selectedPlanKey,
  locked,
  onSelectPlan,
  selectedPlanInfoMark,
}: RaidVotePlanGridProps) {
  const { t } = useTranslation();
  const selectedPlan = plans.find((p) => p.key === selectedPlanKey) ?? plans[0] ?? null;

  return (
    <section>
      <h2 className="wo-raid-plans__heading">{t('raid.howStrike')}</h2>
      <div className="wo-raid-plans__grid">
        {plans.map((plan) => {
          const selected = plan.key === selectedPlan?.key;
          return (
            <Button
              key={plan.key}
              type="button"
              isDisabled={locked}
              aria-pressed={selected}
              onPress={() => onSelectPlan(plan.key)}
              className={clsx('wo-raid-plans__btn', selected && 'wo-raid-plans__btn--selected')}
            >
              <span className="wo-raid-plans__name">{plan.name}</span>
              <span className="wo-raid-plans__voters">
                {plan.voterPortraits
                  .map((file, pos) => ({ uid: `${plan.key}-p-${pos}-${file}`, file }))
                  .map((entry) => (
                    <Portrait key={entry.uid} file={entry.file} alt="" size="2xs" />
                  ))}
              </span>
            </Button>
          );
        })}
      </div>
      {selectedPlan ? (
        <p className="wo-subtitle wo-raid-plans__desc">
          <strong>{selectedPlan.name}</strong>
          {selectedPlanInfoMark} {t('raid.planDetailsHint', { desc: selectedPlan.desc })}
        </p>
      ) : null}
    </section>
  );
}
