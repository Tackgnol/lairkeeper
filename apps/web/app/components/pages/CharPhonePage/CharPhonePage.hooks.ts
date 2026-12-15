import type { RollMode, RollResult } from '@wo/contracts';
import { actionPool } from '@wo/rules';
import { useState } from 'react';
import {
  formatActionFormula,
  type CharacterSheetView,
  type SelectedAction,
} from '../../../lib/character-sheet';
import { useIntentSubmit } from '../../../lib/use-intent-submit';
import type { ActiveDrawerRoll } from './CharPhonePage.models';

/** Manage slide-up action roll drawer state, pool calculation, and character intents on mobile. */
export function useCharPhoneRoll(character: CharacterSheetView) {
  const { data: intentResult, submitIntent } = useIntentSubmit<{
    ok?: boolean;
    data?: { roll?: RollResult | null };
  }>();

  const [drawerAction, setDrawerAction] = useState<SelectedAction | null>(null);
  const [spendHeart, setSpendHeart] = useState(false);

  const usingHeart = spendHeart && character.hearts > 0;

  let activeRoll: ActiveDrawerRoll | null = null;
  if (drawerAction) {
    const rating = character.actionRatings[drawerAction.actionKey] ?? 0;
    const isShocked = character.shockedAttribute === drawerAction.attributeKey;
    activeRoll = {
      actionKey: drawerAction.actionKey,
      pool: actionPool({ rating, spendHeart: usingHeart, shocked: isShocked }),
      formulaNote: formatActionFormula(drawerAction.actionKey, rating, usingHeart, isShocked),
    };
  }

  const handleRoll = (mode: RollMode) => {
    if (!drawerAction) {
      return;
    }
    submitIntent({
      intent: 'roll-action',
      actionKey: drawerAction.actionKey,
      attributeKey: drawerAction.attributeKey,
      spendHeart: String(usingHeart),
      mode,
    });
    setSpendHeart(false);
  };

  return {
    activeRoll,
    spendHeart,
    setSpendHeart,
    result: intentResult?.data?.roll ?? null,
    openRoll: setDrawerAction,
    closeRoll: () => setDrawerAction(null),
    submitIntent,
    handleRoll,
  };
}
