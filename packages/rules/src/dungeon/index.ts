import type { RollResult } from '@wo/contracts';
import { ticksFor } from '#dice';
import type {
  ProjectRequirement,
  RoomGraph,
  RoomLinkEdge,
  ThemeRoomDefense,
  ThemeRoomDefenseKind,
} from '#dungeon/dungeon.models';

export * from '#dungeon/dungeon.models';
export * from '#dungeon/dungeon.schemas';

export const MIN_DUNGEON_TIER = 1;
export const MAX_DUNGEON_TIER = 4;
export const HEALING_ROOM_MIN_TIER = 3;
export const USED_DEFENSE_PENALTY = 1;

const SINGLE_ACTION_REQUIREMENT: ProjectRequirement = {
  kind: 'single_action',
  segments: 0,
};

const TIER_2_CLOCK_REQUIREMENT: ProjectRequirement = {
  kind: 'clock',
  segments: 4,
};

const TIER_3_CLOCK_REQUIREMENT: ProjectRequirement = {
  kind: 'clock',
  segments: 8,
};

/** Build project cost for a room or feature by tier (1 = 1 action, 2 = 4-clock, 3 = 8-clock). */
export function projectRequirement(tier: number): ProjectRequirement {
  // RULES-GAP R7: Theme rooms follow the same tier rules as stronghold rooms.
  if (tier <= 1) {
    return SINGLE_ACTION_REQUIREMENT;
  }
  if (tier === 2) {
    return TIER_2_CLOCK_REQUIREMENT;
  }
  return TIER_3_CLOCK_REQUIREMENT;
}

/** Return the defense kind a theme room acts as at dungeon tier, if any. */
export function themeRoomDefenseKind(
  actsAs: ThemeRoomDefenseKind | null | undefined,
  dungeonTier: number
): ThemeRoomDefense | null {
  if (!actsAs) {
    return null;
  }
  return {
    kind: actsAs,
    tier: Math.max(MIN_DUNGEON_TIER, Math.min(MAX_DUNGEON_TIER, dungeonTier)),
  };
}

/** Build an undirected room graph from room links. */
export function buildRoomGraph(links: readonly RoomLinkEdge[]): RoomGraph {
  const adjacency = new Map<string, Set<string>>();
  const ensure = (id: string): Set<string> => {
    let set = adjacency.get(id);
    if (!set) {
      set = new Set<string>();
      adjacency.set(id, set);
    }
    return set;
  };

  for (const link of links) {
    ensure(link.fromRoomId).add(link.toRoomId);
    ensure(link.toRoomId).add(link.fromRoomId);
  }
  return { adjacency };
}

/** Return sorted neighbouring room IDs connected directly to roomId. */
export function neighbours(graph: RoomGraph, roomId: string): string[] {
  const set = graph.adjacency.get(roomId);
  return set ? [...set].sort() : [];
}

/** A minion pack is aware when invaders are in its room or an adjacent room. */
export function isPackAware(
  graph: RoomGraph,
  packRoomId: string,
  invaderRoomId: string
): boolean {
  if (packRoomId === invaderRoomId) {
    return true;
  }
  return neighbours(graph, invaderRoomId).includes(packRoomId);
}

/** Compute the d6 pool for a dungeon defense duty (tier minus 1 if already used this invasion). */
export function dutyPool(featureTier: number, timesUsedThisInvasion: number): number {
  const penalty = timesUsedThisInvasion > 0 ? USED_DEFENSE_PENALTY : 0;
  return Math.max(0, featureTier - penalty);
}

/** Compute maximum slashes an adventurer can take before being taken out: (tier + 1) * 2. */
export function adventurerMaxSlashes(tier: number): number {
  return (Math.max(0, tier) + 1) * 2;
}

/** Check whether an adventurer is taken out by accumulated slashes. */
export function isAdventurerTakenOut(tier: number, slashes: number): boolean {
  return slashes >= adventurerMaxSlashes(tier);
}

/** Leaving a tier 3 room heals one slash from an adventurer (floored at 0). */
export function healOnLeaveTier3Room(currentSlashes: number, roomTier: number): number {
  if (roomTier >= HEALING_ROOM_MIN_TIER && currentSlashes > 0) {
    return currentSlashes - 1;
  }
  return currentSlashes;
}

/** Convert an invasion defense roll into heart slashes using standard clock/slash ticks. */
export function invasionSlashesForRoll(result: RollResult): number {
  return ticksFor(result);
}
