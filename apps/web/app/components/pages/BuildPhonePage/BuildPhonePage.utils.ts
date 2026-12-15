import { DEFAULT_RACE_KEY } from '../../../lib/races';
import type { BuildDraftAction, BuildDraftSeed, BuildDraftState } from './BuildPhonePage.models';

export const BUILD_STEP = {
  Calling: 'calling',
  Race: 'race',
  Actions: 'actions',
  Impulse: 'impulse',
} as const;

export const BUILD_STEPS = [
  BUILD_STEP.Calling,
  BUILD_STEP.Race,
  BUILD_STEP.Actions,
  BUILD_STEP.Impulse,
] as const;

export const DEFAULT_STARTING_RATINGS: Record<string, number> = {
  scan: 1,
  tinker: 1,
  trick: 1,
  finesse: 1,
  skulk: 1,
  smash: 1,
  banter: 0,
  invoke: 1,
  threaten: 0,
};

/** Return the first item of a backend-validated list or throw loudly instead of inventing a fallback. */
export function firstRequired<T>(items: readonly T[], label: string): T {
  const first = items[0];
  if (first === undefined) {
    throw new Error(`Missing required build reference data: ${label}`);
  }
  return first;
}

/** Create initial 4-step character wizard draft state from backend reference lists. */
export function createInitialBuildDraft(seed: BuildDraftSeed): BuildDraftState {
  return {
    stepIndex: 0,
    callingKey: seed.callingKey,
    name: '',
    raceKey: DEFAULT_RACE_KEY,
    customRace: '',
    look: '',
    ratings: { ...DEFAULT_STARTING_RATINGS },
    impulse: seed.impulse,
    revelry: seed.revelry,
    vileFriend: '',
  };
}

/** Pure state transition reducer for the character builder wizard. */
export function buildDraftReducer(
  state: BuildDraftState,
  action: BuildDraftAction
): BuildDraftState {
  switch (action.type) {
    case 'prev-step':
      return { ...state, stepIndex: Math.max(0, state.stepIndex - 1) };
    case 'next-step':
      return { ...state, stepIndex: Math.min(BUILD_STEPS.length - 1, state.stepIndex + 1) };
    case 'patch':
      return { ...state, ...action.patch };
    case 'set-rating':
      return {
        ...state,
        ratings: { ...state.ratings, [action.actionKey]: action.value },
      };
  }
}

/** Assemble the POST form payload for the create-character route action. */
export function buildCreateCharacterPayload(
  draft: BuildDraftState,
  meta: { csrfToken: string; finalRace: string; callingName: string }
): Record<string, string> {
  return {
    _csrf: meta.csrfToken,
    intent: 'create-character',
    callingKey: draft.callingKey,
    name: draft.name.trim() || `${meta.finalRace} ${meta.callingName}`,
    race: meta.finalRace,
    look: draft.look,
    impulse: draft.callingKey === 'facestealer' ? '' : draft.impulse,
    revelry: draft.revelry,
    vileFriend: draft.vileFriend,
    ratingsJson: JSON.stringify(draft.ratings),
  };
}
