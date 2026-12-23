import { FALLOUT_KIND, type FalloutKind, type FalloutTier } from '@wo/contracts';
import { countCalamityNos, falloutPool } from '@wo/rules';
import { BLOWBACK_PHASE_START_STEP } from '~/lib/fallout';
import type { StageFigure } from '@organisms/Stage/Stage.models';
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

/** Pick the initial Fallout tab from the active cycle step. */
export function defaultFalloutKind(currentCycleStep: number): FalloutKind {
  return currentCycleStep >= BLOWBACK_PHASE_START_STEP
    ? FALLOUT_KIND.Blowback
    : FALLOUT_KIND.Calamity;
}

/** Resolve the charcoal stage cast and presentation tier for Calamity or Blowback at pool 1..3. */
export function getFalloutPresentation(kind: FalloutKind, pool: FalloutTier): FalloutPresentation {
  return {
    tier: pool,
    figures: kind === FALLOUT_KIND.Calamity ? CALAMITY_FIGURES[pool] : BLOWBACK_FIGURES[pool],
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
  const answers = calamity?.reviewState ?? {};
  const pool = falloutPool(kind, activeRecord?.reviewState ?? {});
  const lastRoll = activeRecord?.lastRoll ?? null;

  return {
    activeRecord,
    answers,
    noCount: countCalamityNos(answers),
    pool,
    lastRoll: lastRoll?.dice.length === pool ? lastRoll : null,
    presentation: getFalloutPresentation(kind, pool),
    minorPocketed: isCalamity ? pocketedCounts.minorCalamity : pocketedCounts.minorBlowback,
    majorPocketed: isCalamity ? pocketedCounts.majorCalamity : pocketedCounts.majorBlowback,
  };
}
