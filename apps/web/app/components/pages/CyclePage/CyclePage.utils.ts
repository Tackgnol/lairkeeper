import type { CyclePhaseKey } from '@wo/rules';
import type { PhaseShortcut } from './CyclePage.models';

/** Return the contextual phase shortcut link (fallout or raid) for the active cycle phase. */
export function resolvePhaseShortcut(
  phase: CyclePhaseKey,
  campaignId: string,
  labels: { openFallout: string; openRaid: string }
): PhaseShortcut | null {
  if (phase === 'calamity' || phase === 'blowback') {
    return { href: `/c/${campaignId}/fallout`, label: labels.openFallout };
  }
  if (phase === 'raiding') {
    return { href: `/c/${campaignId}/raid`, label: labels.openRaid };
  }
  return null;
}
