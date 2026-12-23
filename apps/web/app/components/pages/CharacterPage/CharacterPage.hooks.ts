import type { RollMode, RollResult } from '@wo/contracts';
import { actionPool } from '@wo/rules';
import { useState } from 'react';
import {
  formatActionFormula,
  type CharacterSheetView,
  type SelectedAction,
} from '~/lib/character-sheet';
import { useIntentSubmit } from '~/lib/use-intent-submit';

/** Manage selected action, roll drawer, dark-heart toggle, pool calculation, and roll intent submission. */
export function useCharacterRoll(
  character: CharacterSheetView,
  lastRoll: RollResult | null,
  narrow: boolean
) {
  const { data: intentResult, submitIntent: submit } = useIntentSubmit<{
    ok?: boolean;
    data?: { roll?: RollResult | null };
  }>();
  const submitIntent = (fields: Record<string, string>) =>
    submit({ ...fields, characterId: character.id });

  const [selectedAction, setSelectedAction] = useState<SelectedAction>({
    actionKey: 'tinker',
    attributeKey: 'brains',
  });
  const [spendHeart, setSpendHeart] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  // The drawer only exists on narrow screens; close it when the viewport widens so it does not reappear later.
  if (drawerOpen && !narrow) {
    setDrawerOpen(false);
  }

  const selectedRating = character.actionRatings[selectedAction.actionKey] ?? 0;
  const isShocked = character.shockedAttribute === selectedAction.attributeKey;
  const usingHeart = spendHeart && character.hearts > 0;
  const pool = actionPool({
    rating: selectedRating,
    spendHeart: usingHeart,
    shocked: isShocked,
  });

  const handleActionRoll = (mode: RollMode) => {
    submitIntent({
      intent: 'roll-action',
      actionKey: selectedAction.actionKey,
      attributeKey: selectedAction.attributeKey,
      spendHeart: String(usingHeart),
      mode,
    });
    setSpendHeart(false);
  };

  return {
    selectedAction,
    setSelectedAction,
    drawerOpen,
    openDrawer: () => setDrawerOpen(true),
    closeDrawer: () => setDrawerOpen(false),
    spendHeart,
    setSpendHeart,
    pool,
    formulaNote: formatActionFormula(
      selectedAction.actionKey,
      selectedRating,
      usingHeart,
      isShocked
    ),
    activeResult: intentResult?.data?.roll ?? lastRoll,
    submitIntent,
    handleActionRoll,
  };
}
