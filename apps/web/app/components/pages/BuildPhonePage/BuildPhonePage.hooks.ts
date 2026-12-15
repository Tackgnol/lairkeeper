import { useReducer } from 'react';
import { useTranslation } from 'react-i18next';
import { resolveRaceName } from '../../../lib/races';
import type {
  BuildDraftFields,
  BuildPhonePageProps,
  BuildStep,
} from './BuildPhonePage.models';
import {
  BUILD_STEP,
  BUILD_STEPS,
  buildDraftReducer,
  createInitialBuildDraft,
  firstRequired,
} from './BuildPhonePage.utils';

/** Encapsulates the 4-step character wizard draft, navigation, and derived values. */
export function useBuildWizard({
  callings,
  impulses,
  revelries,
}: Pick<BuildPhonePageProps, 'callings' | 'impulses' | 'revelries'>) {
  const { t } = useTranslation();
  const [draft, dispatch] = useReducer(
    buildDraftReducer,
    {
      callingKey: firstRequired(callings, 'callings').key,
      impulse: firstRequired(impulses, 'impulses'),
      revelry: firstRequired(revelries, 'revelries'),
    },
    createInitialBuildDraft
  );

  const step: BuildStep = BUILD_STEPS[draft.stepIndex] ?? BUILD_STEP.Calling;
  const selectedCalling =
    callings.find((c) => c.key === draft.callingKey) ?? firstRequired(callings, 'callings');
  const finalRace = resolveRaceName(
    draft.raceKey,
    draft.customRace,
    (key) => t(`build.races.${key}`),
    t('build.defaultCustomRace')
  );

  return {
    draft,
    step,
    isFirstStep: draft.stepIndex === 0,
    isLastStep: draft.stepIndex === BUILD_STEPS.length - 1,
    selectedCalling,
    finalRace,
    nextLabel:
      step === BUILD_STEP.Calling
        ? t('build.beCalling', { name: selectedCalling.name })
        : t('actions.next'),
    goBack: () => dispatch({ type: 'prev-step' }),
    goNext: () => dispatch({ type: 'next-step' }),
    patch: (patch: Partial<BuildDraftFields>) => dispatch({ type: 'patch', patch }),
    setRating: (actionKey: string, value: number) =>
      dispatch({ type: 'set-rating', actionKey, value }),
  };
}
