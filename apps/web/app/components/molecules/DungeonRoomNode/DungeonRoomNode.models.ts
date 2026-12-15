import type { Node } from '@xyflow/react';

export interface DungeonRoomPackBadge {
  id: string;
  name: string;
  tokenFile: string;
  aware?: boolean;
}

export interface DungeonRoomInvaderToken {
  id: string;
  name: string;
  tokenFile: string;
}

export interface RoomFrameState {
  isBuilding: boolean;
  isVisited: boolean;
  isSelected: boolean;
}

export interface DoorwayMaskRect {
  corridorId: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DungeonRoomNodeData extends Record<string, unknown> {
  name: string;
  tilt: number;
  isBuilding: boolean;
  isVisited: boolean;
  isSelected: boolean;
  editable: boolean;
  glyphFile: string;
  featureTokens: readonly string[];
  packs: readonly DungeonRoomPackBadge[];
  invaders: readonly DungeonRoomInvaderToken[];
}

export type DungeonRoomFlowNode = Node<DungeonRoomNodeData, 'room'>;
