import { computeLootDice } from '@wo/rules';
import { selectRaidChoices } from '~/lib/raid-choices';
import type { RaidVotePageProps } from './RaidVotePage.models';

/** Resolve selected faction, selected plan, and loot preview for RaidVotePage. */
export function resolveRaidVoteView(
  props: Pick<RaidVotePageProps, 'layout' | 'factions' | 'plans' | 'myVote'>
) {
  const { selectedFaction, selectedPlan } = selectRaidChoices({
    ...props.myVote,
    factions: props.factions,
    plans: props.plans,
  });
  const loot = computeLootDice({
    dungeonTier: props.layout.dungeonTier,
    targetFactionTier: selectedFaction?.tier ?? null,
    goodLootSources: 1,
    adventurersTakenOut: 0,
  });

  return { selectedFaction, selectedPlan, loot };
}
