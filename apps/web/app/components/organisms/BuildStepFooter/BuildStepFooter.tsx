import { useTranslation } from 'react-i18next';
import { InkButton } from '@atoms/InkButton/InkButton';
import type { BuildStepFooterProps } from './BuildStepFooter.models';
import './BuildStepFooter.styles.css';

/** Pure wizard footer bar for Build a Wicked One (Back, Next, and Finish actions). */
export function BuildStepFooter({
  isFirstStep,
  isLastStep,
  nextLabel,
  isFinishing,
  onBack,
  onNext,
  onFinish,
}: BuildStepFooterProps) {
  const { t } = useTranslation();

  return (
    <div className="wo-build-footer">
      {!isFirstStep ? (
        <InkButton variant="secondary" onPress={onBack}>
          {t('actions.back')}
        </InkButton>
      ) : null}
      {!isLastStep ? (
        <InkButton variant="primary" fullWidth onPress={onNext}>
          {nextLabel}
        </InkButton>
      ) : (
        <InkButton variant="primary" fullWidth isDisabled={isFinishing} onPress={onFinish}>
          {t('build.finishBuild')}
        </InkButton>
      )}
    </div>
  );
}
