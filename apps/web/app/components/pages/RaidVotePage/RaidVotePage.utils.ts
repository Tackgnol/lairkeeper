import { computeLootDice } from '@wo/rules';
import type { RaidVotePageProps } from './RaidVotePage.models';

/** Resolve selected faction, selected plan, loot preview, and vote availability for RaidVotePage. */
export function resolveRaidVoteView(
  props: Pick<RaidVotePageProps, 'layout' | 'raidId' | 'factions' | 'plans' | 'myVote'>,
  labels: { votingDisabled: string; noActiveRaid: string }
) {
  const selectedFaction =
    props.factions.find((f) => f.id === props.myVote.targetFactionId) ?? props.factions[0] ?? null;
  const selectedPlan =
    props.plans.find((p) => p.key === props.myVote.planKey) ?? props.plans[0] ?? null;
  const loot = computeLootDice({
    dungeonTier: props.layout.dungeonTier,
    targetFactionTier: selectedFaction?.tier ?? 0,
    goodLootSources: 1,
    adventurersTakenOut: 0,
  });
  const canVote = props.layout.playersVoteOnRaids && props.raidId !== null;
  const blockedMessage = !props.layout.playersVoteOnRaids
    ? labels.votingDisabled
    : !props.raidId
      ? labels.noActiveRaid
      : null;

  return { selectedFaction, selectedPlan, loot, canVote, blockedMessage };
}
