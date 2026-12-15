import { describe, expect, it } from 'vitest';
import {
  adventurerMaxSlashes,
  buildRoomGraph,
  dutyPool,
  healOnLeaveTier3Room,
  invasionSlashesForRoll,
  isAdventurerTakenOut,
  isPackAware,
  neighbours,
  projectRequirement,
  projectRequirementSchema,
  themeRoomDefenseKind,
  themeRoomDefenseSchema,
} from '#dungeon';

const DEMO_LINKS = [
  { fromRoomId: 'entrance', toRoomId: 'guard' },
  { fromRoomId: 'guard', toRoomId: 'clair' },
  { fromRoomId: 'guard', toRoomId: 'prison' },
  { fromRoomId: 'guard', toRoomId: 'pit' },
  { fromRoomId: 'guard', toRoomId: 'barracks' },
  { fromRoomId: 'pit', toRoomId: 'war' },
  { fromRoomId: 'barracks', toRoomId: 'mlair' },
  { fromRoomId: 'pit', toRoomId: 'stair' },
  { fromRoomId: 'barracks', toRoomId: 'stair' },
  { fromRoomId: 'stair', toRoomId: 'sanctum' },
];

describe('WO-023 dungeon and invasion rules', () => {
  it('returns build project requirements by tier', () => {
    expect(projectRequirementSchema.parse(projectRequirement(1))).toEqual({
      kind: 'single_action',
      segments: 0,
    });
    expect(projectRequirementSchema.parse(projectRequirement(2))).toEqual({
      kind: 'clock',
      segments: 4,
    });
    expect(projectRequirementSchema.parse(projectRequirement(3))).toEqual({
      kind: 'clock',
      segments: 8,
    });
  });

  it('derives theme room defense kind at dungeon tier', () => {
    expect(themeRoomDefenseKind(null, 2)).toBeNull();
    expect(themeRoomDefenseSchema.parse(themeRoomDefenseKind('creature', 2))).toEqual({
      kind: 'creature',
      tier: 2,
    });
    expect(themeRoomDefenseSchema.parse(themeRoomDefenseKind('trap', 0))).toEqual({
      kind: 'trap',
      tier: 1,
    });
  });

  it('matches the Gnawing Deep canvas room graph and minion awareness', () => {
    const graph = buildRoomGraph(DEMO_LINKS);
    expect(neighbours(graph, 'entrance')).toEqual(['guard']);
    expect(neighbours(graph, 'guard')).toEqual(['barracks', 'clair', 'entrance', 'pit', 'prison']);
    expect(neighbours(graph, 'pit')).toEqual(['guard', 'stair', 'war']);
    expect(neighbours(graph, 'unknown')).toEqual([]);

    expect(isPackAware(graph, 'guard', 'guard')).toBe(true);
    expect(isPackAware(graph, 'pit', 'guard')).toBe(true);
    expect(isPackAware(graph, 'mlair', 'guard')).toBe(false);
  });

  it('computes duty pool, adventurer slashes, and tier-3 leave heal', () => {
    expect(dutyPool(2, 0)).toBe(2);
    expect(dutyPool(2, 1)).toBe(1);
    expect(dutyPool(1, 2)).toBe(0);
    expect(dutyPool(0, 1)).toBe(0);

    expect(adventurerMaxSlashes(3)).toBe(8);
    expect(isAdventurerTakenOut(3, 7)).toBe(false);
    expect(isAdventurerTakenOut(3, 8)).toBe(true);
    expect(healOnLeaveTier3Room(3, 3)).toBe(2);
    expect(healOnLeaveTier3Room(0, 3)).toBe(0);
    expect(healOnLeaveTier3Room(3, 2)).toBe(3);

    expect(invasionSlashesForRoll({ dice: [6, 6], kept: 6, keptIndex: 0, twoSixes: true })).toBe(3);
    expect(invasionSlashesForRoll({ dice: [2, 5], kept: 5, keptIndex: 1, twoSixes: false })).toBe(1);
  });
});
