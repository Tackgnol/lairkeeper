export interface MapRoomItem {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  tilt: number;
  isBuilding: boolean;
  glyphFile: string;
  featureTokens: string[];
}

export interface MapLinkItem {
  id: string;
  fromRoomId: string;
  toRoomId: string;
}

export interface MapPackBadge {
  id: string;
  name: string;
  roomId: string;
  tokenFile: string;
  aware?: boolean;
}

export interface MapInvaderToken {
  id: string;
  name: string;
  tokenFile: string;
}

export interface RoomDragOverride {
  x: number;
  y: number;
  baseX: number;
  baseY: number;
}

export interface DungeonMapProps {
  rooms: readonly MapRoomItem[];
  links: readonly MapLinkItem[];
  selectedRoomId?: string | null;
  onSelectRoom?: (roomId: string) => void;
  visitedRoomIds?: readonly string[];
  activeInvasionRoomId?: string | null;
  packs?: readonly MapPackBadge[];
  invaderTokens?: readonly MapInvaderToken[];
  editable?: boolean;
  onMoveRoom?: (roomId: string, x: number, y: number) => void;
  onConnectRooms?: (fromRoomId: string, toRoomId: string) => void;
  onDeleteLink?: (linkId: string) => void;
}
