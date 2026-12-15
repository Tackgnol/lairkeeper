import type { InkSelectOption } from '../../atoms/InkSelect/InkSelect.models';
import type { DungeonInspectorOwner } from './DungeonInspector.models';

export const DEFENSE_TIERS = [1, 2, 3] as const;

/** Index duty owners by memberId for O(1) lookup per defense row. */
export function indexOwnersById(
  owners: readonly DungeonInspectorOwner[]
): Map<string, DungeonInspectorOwner> {
  return new Map(owners.map((owner) => [owner.memberId, owner]));
}

/** Build InkSelect options for defense tier selection. */
export function buildDefenseTierOptions(formatTier: (tier: number) => string): InkSelectOption[] {
  return DEFENSE_TIERS.map((tier) => ({
    value: String(tier),
    label: formatTier(tier),
  }));
}

/** Build InkSelect options for room defense duty owners. */
export function buildDutyOwnerOptions(owners: readonly DungeonInspectorOwner[]): InkSelectOption[] {
  return owners.map((owner) => ({
    value: owner.memberId,
    label: owner.displayName,
  }));
}
