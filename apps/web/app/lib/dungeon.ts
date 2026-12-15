import type {
  DungeonInspectorFeature,
  DungeonInspectorOwner,
} from '../components/organisms/DungeonInspector/DungeonInspector.models';
import type { CampaignLayoutContextData } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';

export interface DungeonRoomDetail {
  id: string;
  roomKey: string;
  name: string;
  kind: string;
  effect: string;
  x: number;
  y: number;
  width: number;
  height: number;
  tilt: number;
  tier: number;
  isBuilding: boolean;
  buildFilled: number;
  buildSize: number;
  atmosphericTraits: string[];
  glyphFile: string;
}

export interface DungeonFeatureDetail extends DungeonInspectorFeature {
  roomId: string;
}

export type DungeonDutyOwner = DungeonInspectorOwner;

export type DungeonThemeBuildStatus =
  | { state: 'not_started' }
  | { state: 'building'; filled: number; size: number }
  | { state: 'built' };

export interface DungeonThemeRoomRef {
  key: string;
  name: string;
  materials: string[];
  status: DungeonThemeBuildStatus;
}

export interface DungeonLinkItem {
  id: string;
  fromRoomId: string;
  toRoomId: string;
}

export interface DungeonPackItem {
  id: string;
  name: string;
  roomId: string | null;
  tokenFile: string;
}

export interface DungeonViewProps {
  layout: CampaignLayoutContextData;
  rooms: readonly DungeonRoomDetail[];
  links: readonly DungeonLinkItem[];
  features: readonly DungeonFeatureDetail[];
  packs: readonly DungeonPackItem[];
  dutyOwners: readonly DungeonDutyOwner[];
  themeRooms: readonly DungeonThemeRoomRef[];
}

/** Pick the guard post by default (or the first room) when opening the dungeon map. */
export function defaultSelectedRoomId(rooms: readonly DungeonRoomDetail[]): string {
  return rooms.find((r) => r.roomKey === 'guard_post')?.id ?? rooms[0]?.id ?? '';
}

/** Attach each room's defense token files for rendering on the dungeon map. */
export function enrichMapRooms(
  rooms: readonly DungeonRoomDetail[],
  features: readonly DungeonFeatureDetail[]
) {
  return rooms.map((room) => ({
    ...room,
    featureTokens: features.filter((f) => f.roomId === room.id).map((f) => f.tokenFile),
  }));
}
