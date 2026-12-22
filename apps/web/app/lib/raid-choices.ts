import { RAID_KIND, RAID_KINDS, type RaidKind } from '@wo/contracts';
import type { RaidFactionItem } from './raid-board';

/** Find the chosen faction and plan; no faction is ever assumed, and the first plan stands in for an unknown key. */
export function selectRaidChoices<P extends { key: string }>(params: {
  targetFactionId: string | null;
  planKey: string | null;
  factions: readonly RaidFactionItem[];
  plans: readonly P[];
}) {
  return {
    selectedFaction: params.factions.find((f) => f.id === params.targetFactionId) ?? null,
    selectedPlan: params.plans.find((p) => p.key === params.planKey) ?? params.plans[0] ?? null,
  };
}

/** List the kinds a GM can pick; pillaging appears only once a setup raid has opened the way. */
export function availableRaidKinds(raid: { kind: RaidKind; setupReady: boolean }): RaidKind[] {
  return RAID_KINDS.filter(
    (kind) => kind !== RAID_KIND.Pillage || raid.setupReady || raid.kind === RAID_KIND.Pillage
  );
}
