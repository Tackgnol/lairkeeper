import {
  MOUTH_HALF,
  ROOM_H,
  ROOM_W,
  WALL_GAP_DEPTH,
} from '../../../lib/dungeon-geometry/dungeon-geometry.constants';
import type { Doorway } from '../../../lib/dungeon-geometry/dungeon-geometry.models';
import { inkRect } from '../../../lib/ink/ink';
import type { InkPath } from '../../../lib/ink/ink.models';
import type { DoorwayMaskRect, RoomFrameState } from './DungeonRoomNode.models';

const FRAME_INSET = 2;

/** Build Rough.js room frame paths in 168×104 pixel space; fill and outline use separate seeds so selection never shifts wobble. */
export function buildRoomFrame(seed: number, state: RoomFrameState): InkPath[] {
  const rectW = ROOM_W - FRAME_INSET * 2;
  const rectH = ROOM_H - FRAME_INSET * 2;

  const fillPaths = state.isBuilding
    ? []
    : inkRect(FRAME_INSET, FRAME_INSET, rectW, rectH, {
        seed: seed + 1,
        stroke: 'none',
        fill: 'paper',
      });

  const stroke = state.isSelected ? 'blood' : 'ink';
  const strokeWidth = state.isSelected ? 2.6 : state.isVisited ? 2.2 : 1.8;

  const outlinePaths = inkRect(FRAME_INSET, FRAME_INSET, rectW, rectH, {
    seed,
    stroke,
    fill: 'none',
    strokeWidth,
    strokeLineDash: state.isBuilding ? [6, 4] : undefined,
  });

  return [...fillPaths, ...outlinePaths];
}

/** Build a stable SVG mask id for a room node without using React useId(). */
export function buildRoomMaskId(roomId: string): string {
  return `wo-room-mask-${roomId.replace(/[^A-Za-z0-9_-]/g, '')}`;
}

/** Convert room-local doorways into black cutout rectangles for the wall SVG mask. */
export function buildDoorwayMaskRects(doorways: readonly Doorway[]): DoorwayMaskRect[] {
  return doorways.map((doorway) => {
    const isHorizontal = doorway.side === 'top' || doorway.side === 'bottom';
    const width = isHorizontal ? 2 * MOUTH_HALF : WALL_GAP_DEPTH;
    const height = isHorizontal ? WALL_GAP_DEPTH : 2 * MOUTH_HALF;
    return {
      corridorId: doorway.corridorId,
      x: doorway.local.x - width / 2,
      y: doorway.local.y - height / 2,
      width,
      height,
    };
  });
}
