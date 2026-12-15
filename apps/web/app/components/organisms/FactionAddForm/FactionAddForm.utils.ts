import {
  FACTION_ALIGNMENTS,
  FACTION_TIERS,
  type FactionAlignment,
  type FactionTier,
} from '@wo/contracts';
import type { InkSelectOption } from '../../atoms/InkSelect/InkSelect.models';

export const DEFAULT_FACTION_ALIGNMENT: FactionAlignment = 'neutral';
export const DEFAULT_FACTION_TIER: FactionTier = 2;

/** Build localized InkSelect options for faction alignment. */
export function buildAlignmentOptions(
  formatAlignment: (alignment: FactionAlignment) => string
): InkSelectOption[] {
  return FACTION_ALIGNMENTS.map((alignment) => ({
    value: alignment,
    label: formatAlignment(alignment),
  }));
}

/** Build localized InkSelect options for faction tiers 0..4. */
export function buildFactionTierOptions(
  formatTier: (tier: FactionTier) => string
): InkSelectOption[] {
  return FACTION_TIERS.map((tier) => ({
    value: String(tier),
    label: formatTier(tier),
  }));
}
