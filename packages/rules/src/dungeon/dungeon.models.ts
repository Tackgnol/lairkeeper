import type { DungeonFeatureKind, ThemeRoomDefenseKind } from '@wo/contracts';
import type { z } from 'zod';
import type {
  projectRequirementKindSchema,
  projectRequirementSchema,
  themeRoomDefenseSchema,
} from '#dungeon/dungeon.schemas';

export type { DungeonFeatureKind, ThemeRoomDefenseKind };

export type ProjectRequirementKind = z.infer<typeof projectRequirementKindSchema>;
export type ProjectRequirement = z.infer<typeof projectRequirementSchema>;
export type ThemeRoomDefense = z.infer<typeof themeRoomDefenseSchema>;

export interface RoomLinkEdge {
  fromRoomId: string;
  toRoomId: string;
}

export interface RoomGraph {
  adjacency: Map<string, Set<string>>;
}
