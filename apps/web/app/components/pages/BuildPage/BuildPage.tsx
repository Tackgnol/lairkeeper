import { cycleStepKeyAt } from '@wo/rules';
import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { useNavigation, useSubmit } from 'react-router';
import { useCsrfToken } from '~/lib/csrf';
import { useGrimoireMoment } from '~/lib/grimoire';
import { BuildActionsStep } from '@organisms/BuildActionsStep/BuildActionsStep';
import { BuildCallingStep } from '@organisms/BuildCallingStep/BuildCallingStep';
import { BuildIdentityStep } from '@organisms/BuildIdentityStep/BuildIdentityStep';
import { BuildPersonalityStep } from '@organisms/BuildPersonalityStep/BuildPersonalityStep';
import { BuildStepFooter } from '@organisms/BuildStepFooter/BuildStepFooter';
import { AppShell } from '@templates/AppShell/AppShell';
import { useBuildWizard } from './BuildPage.hooks';
import type { BuildPageProps } from './BuildPage.models';
import { BUILD_STEP, BUILD_STEPS, buildCreateCharacterPayload } from './BuildPage.utils';
import './BuildPage.styles.css';

/** 4-step character builder (Calling, Race & look, Actions, Impulse) for WO-070. */
export function BuildPage({
  layout,
  startingActionDots,
  callings,
  impulses,
  revelries,
}: BuildPageProps) {
  const { t } = useTranslation();
  const submit = useSubmit();
  const navigation = useNavigation();
  const csrfToken = useCsrfToken();
  const wizard = useBuildWizard({ callings, impulses, revelries });
  const { draft, step } = wizard;

  useGrimoireMoment({
    screen: 'build',
    step: cycleStepKeyAt(layout.currentCycleStep),
    state: draft.callingKey ? { calling: draft.callingKey } : undefined,
  });

  const handleFinish = () => {
    submit(
      buildCreateCharacterPayload(draft, {
        csrfToken,
        finalRace: wizard.finalRace,
        callingName: wizard.selectedCalling.name,
      }),
      { method: 'post' }
    );
  };

  return (
    <AppShell
      layout={layout}
      currentPath={`/c/${layout.campaignId}/build`}
      measure="wide"
      header={
        <div>
          <h1 className="wo-build__title">{t('build.title')}</h1>
          <div className="wo-build__campaign">{layout.campaignName}</div>
          <div className="wo-build__steps">
            {BUILD_STEPS.map((stepKey, idx) => (
              <div
                key={stepKey}
                className={clsx(
                  'wo-build__step',
                  idx <= draft.stepIndex && 'wo-build__step--active'
                )}
              >
                {t(`build.steps.${stepKey}`)}
              </div>
            ))}
          </div>
        </div>
      }
      footer={
        <BuildStepFooter
          isFirstStep={wizard.isFirstStep}
          isLastStep={wizard.isLastStep}
          nextLabel={wizard.nextLabel}
          isFinishing={navigation.state !== 'idle'}
          onBack={wizard.goBack}
          onNext={wizard.goNext}
          onFinish={handleFinish}
        />
      }
    >
      {step === BUILD_STEP.Calling ? (
        <BuildCallingStep
          callings={callings}
          selectedKey={draft.callingKey}
          onSelect={(callingKey) => wizard.patch({ callingKey })}
        />
      ) : null}
      {step === BUILD_STEP.Race ? (
        <BuildIdentityStep
          name={draft.name}
          raceKey={draft.raceKey}
          customRace={draft.customRace}
          look={draft.look}
          onNameChange={(name) => wizard.patch({ name })}
          onRaceChange={(raceKey) => wizard.patch({ raceKey })}
          onCustomRaceChange={(customRace) => wizard.patch({ customRace })}
          onLookChange={(look) => wizard.patch({ look })}
        />
      ) : null}
      {step === BUILD_STEP.Actions ? (
        <BuildActionsStep
          ratings={draft.ratings}
          startingActionDots={startingActionDots}
          onRatingChange={wizard.setRating}
        />
      ) : null}
      {step === BUILD_STEP.Impulse ? (
        <BuildPersonalityStep
          callingKey={draft.callingKey}
          impulse={draft.impulse}
          revelry={draft.revelry}
          vileFriend={draft.vileFriend}
          impulses={impulses}
          revelries={revelries}
          onImpulseChange={(impulse) => wizard.patch({ impulse })}
          onRevelryChange={(revelry) => wizard.patch({ revelry })}
          onVileFriendChange={(vileFriend) => wizard.patch({ vileFriend })}
        />
      ) : null}
    </AppShell>
  );
}
