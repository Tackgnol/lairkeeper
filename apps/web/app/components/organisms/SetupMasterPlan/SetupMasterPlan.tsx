import { useTranslation } from 'react-i18next';
import { Form } from 'react-router';
import { CsrfInput } from '../../atoms/CsrfInput/CsrfInput';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { WriteInLine } from '../../atoms/WriteInLine/WriteInLine';
import { RuledList } from '../../molecules/RuledList/RuledList';
import { RuledRow } from '../../molecules/RuledRow/RuledRow';
import type { SetupMasterPlanProps } from './SetupMasterPlan.models';
import './SetupMasterPlan.styles.css';

/** Editable list of Master Plan steps and final goal on the campaign setup screen. */
export function SetupMasterPlan({ steps, canEdit }: SetupMasterPlanProps) {
  const { t } = useTranslation();

  return (
    <section aria-label={t('setup.masterPlan')}>
      <h2>{t('setup.masterPlan')}</h2>
      <RuledList>
        {steps.map((step) => (
          <RuledRow key={step.id}>
            <Form method="post" className="wo-setup-plan__row">
              <CsrfInput />
              <input type="hidden" name="intent" value="set-plan-step" />
              <input type="hidden" name="stepId" value={step.id} />
              <strong>{step.isFinalGoal ? '★' : `${step.position + 1}.`}</strong>
              <WriteInLine
                name="text"
                defaultValue={step.text}
                sizeVariant={step.isFinalGoal ? 'heading' : 'body'}
                placeholder={
                  step.isFinalGoal ? t('setup.finalGoal') : t('setup.planStepPlaceholder')
                }
                disabled={!canEdit}
              />
              {canEdit ? (
                <InkButton type="submit" variant="secondary">
                  {t('actions.save')}
                </InkButton>
              ) : null}
            </Form>
          </RuledRow>
        ))}
      </RuledList>
    </section>
  );
}
