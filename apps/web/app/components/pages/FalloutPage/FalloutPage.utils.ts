import { calamityDiceForReview } from '@wo/rules';
import {
  BLOWBACK_PHASE_START_STEP,
  CALAMITY_QUESTION_KEYS,
  DEFAULT_BLOWBACK_TIER,
  FALLOUT_KIND,
  type FalloutKind,
  type FalloutTier,
} from '../../../lib/fallout';
import type { StageFigure } from '../../organisms/Stage/Stage.models';
import type {
  FalloutPocketedCounts,
  FalloutPresentation,
  FalloutRecordView,
  ResolvedFalloutView,
} from './FalloutPage.models';

const CALAMITY_FIGURES: Record<FalloutTier, StageFigure[]> = {
  3: [
    { file: 'imp-dancing.png', alt: 'Dancing imp' },
    { file: 'imp-overjoyed.png', alt: 'Overjoyed imp' },
  ],
  2: [
    { file: 'imp-smug.png', alt: 'Smug imp' },
    { file: 'imp-hungry.png', alt: 'Hungry imp' },
    { file: 'imp-sleeping.png', alt: 'Sleeping imp' },
  ],
  1: [
    { file: 'imp-attacking.png', alt: 'Attacking imp' },
    { file: 'imp-punching.png', alt: 'Punching imp' },
    { file: 'imp-pouncing.png', alt: 'Pouncing imp' },
  ],
};

const BLOWBACK_FIGURES: Record<FalloutTier, StageFigure[]> = {
  3: [{ file: 'imp-laughing.png', alt: 'Laughing imp' }],
  2: [{ file: 'afig-ranger.png', alt: 'Scout ranger' }],
  1: [
    { file: 'adv-knight.png', alt: 'Knight' },
    { file: 'afig-cleric.png', alt: 'Cleric' },
    { file: 'afig-ranger.png', alt: 'Ranger' },
  ],
};

/** Clamp any numeric dice pool into the 1..3 fallout presentation tier. */
export function clampFalloutTier(pool: number): FalloutTier {
  if (pool <= 1) {
    return 1;
  }
  if (pool >= 3) {
    return 3;
  }
  return 2;
}

/** Pick the initial Fallout tab from the active cycle step. */
export function defaultFalloutKind(currentCycleStep: number): FalloutKind {
  return currentCycleStep >= BLOWBACK_PHASE_START_STEP
    ? FALLOUT_KIND.Blowback
    : FALLOUT_KIND.Calamity;
}

/** Resolve the charcoal stage cast and presentation tier for Calamity or Blowback at pool 1..3. */
export function getFalloutPresentation(kind: FalloutKind, pool: number): FalloutPresentation {
  const tier = clampFalloutTier(pool);
  return {
    tier,
    figures: kind === FALLOUT_KIND.Calamity ? CALAMITY_FIGURES[tier] : BLOWBACK_FIGURES[tier],
  };
}

/** Derive active record, dice pool, stage cast, and pocketed counts for the selected Fallout tab. */
export function resolveFalloutView(
  kind: FalloutKind,
  calamity: FalloutRecordView | null,
  blowback: FalloutRecordView | null,
  pocketedCounts: FalloutPocketedCounts
): ResolvedFalloutView {
  const isCalamity = kind === FALLOUT_KIND.Calamity;
  const activeRecord = isCalamity ? calamity : blowback;
  const answers = (calamity?.reviewState ?? {}) as Record<string, boolean>;
  const noCount = CALAMITY_QUESTION_KEYS.filter((key) => Boolean(answers[key])).length;
  const rawTier = Number(
    (blowback?.reviewState?.reviewTier as number | undefined) ?? DEFAULT_BLOWBACK_TIER
  );
  const blowbackPool = Number.isInteger(rawTier) ? clampFalloutTier(rawTier) : DEFAULT_BLOWBACK_TIER;
  const pool = isCalamity ? calamityDiceForReview(noCount) : blowbackPool;

  return {
    activeRecord,
    answers,
    noCount,
    pool,
    presentation: getFalloutPresentation(kind, pool),
    minorPocketed: isCalamity ? pocketedCounts.minorCalamity : pocketedCounts.minorBlowback,
    majorPocketed: isCalamity ? pocketedCounts.majorCalamity : pocketedCounts.majorBlowback,
  };
}
