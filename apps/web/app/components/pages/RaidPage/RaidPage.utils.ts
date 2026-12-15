import type { RaidFactionItem, RaidPlanRef } from './RaidPage.models';

/** Derive the active target faction, plan, and subtitle metadata for Plan a Raid. */
export function resolveRaidSelection(params: {
  raidTargetId: string | null | undefined;
  raidPlanKey: string | null | undefined;
  factions: readonly RaidFactionItem[];
  plans: readonly RaidPlanRef[];
}) {
  const selectedFaction =
    params.factions.find((f) => f.id === params.raidTargetId) ?? params.factions[0] ?? null;
  const selectedPlan =
    params.plans.find((p) => p.key === params.raidPlanKey) ?? params.plans[0] ?? null;
  return { selectedFaction, selectedPlan };
}
