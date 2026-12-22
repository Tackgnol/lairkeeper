import { computeLootDice } from '@wo/rules';
import type { RaidVotePageProps } from './RaidVotePage.models';

/** Resolve selected faction, selected plan, and loot preview for RaidVotePage. */
export function resolveRaidVoteView(
  props: Pick<RaidVotePageProps, 'layout' | 'factions' | 'plans' | 'myVote'>
) {
  const selectedFaction =
    props.factions.find((f) => f.id === props.myVote.targetFactionId) ?? null;
  const selectedPlan =
    props.plans.find((p) => p.key === props.myVote.planKey) ?? props.plans[0] ?? null;
  const loot = computeLootDice({
    dungeonTier: props.layout.dungeonTier,
    targetFactionTier: selectedFaction?.tier ?? 0,
    goodLootSources: 1,
    adventurersTakenOut: 0,
  });

  return { selectedFaction, selectedPlan, loot };
}
