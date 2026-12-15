import type { Connection, NodeChangeset } from '@xyflow/react';
import { ROOM_H, ROOM_W } from '../../../lib/dungeon-geometry/dungeon-geometry.constants';
import type { CorridorLink, RoomBox } from '../../../lib/dungeon-geometry/dungeon-geometry.models';
import type { DungeonCorridorFlowEdge } from '../../molecules/DungeonCorridorEdge/DungeonCorridorEdge.models';
import type { DungeonRoomFlowNode } from '../../molecules/DungeonRoomNode/DungeonRoomNode.models';
import type {
  MapInvaderToken,
  MapLinkItem,
  MapPackBadge,
  MapRoomItem,
  RoomDragOverride,
} from './DungeonMap.models';

const ROOM_COLLISION_GAP = 28;
const MAX_COLLISION_STEPS = 200;

/** Build canonical undirected pair key for two room IDs. */
function undirectedEdgeKey(a: string, b: string): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

/** Build the set of undirected room-pair keys traversed in consecutive visitedRoomIds steps. */
export function buildTraversedEdgeKeys(visitedRoomIds: readonly string[]): Set<string> {
  const keys = new Set<string>();
  for (let i = 1; i < visitedRoomIds.length; i += 1) {
    const prev = visitedRoomIds[i - 1];
    const curr = visitedRoomIds[i];
    if (prev && curr && prev !== curr) {
      keys.add(undirectedEdgeKey(prev, curr));
    }
  }
  return keys;
}

/** Convert dungeon rooms and active overlays into React Flow room nodes. */
export function buildFlowNodes(input: {
  rooms: readonly MapRoomItem[];
  dragOverrides: Readonly<Record<string, RoomDragOverride>>;
  draggingRoomIds: ReadonlySet<string>;
  selectedRoomId?: string | null;
  activeInvasionRoomId?: string | null;
  visitedRoomIds: readonly string[];
  packs: readonly MapPackBadge[];
  invaderTokens: readonly MapInvaderToken[];
  editable: boolean;
}): DungeonRoomFlowNode[] {
  const visitedSet = new Set(input.visitedRoomIds);

  return input.rooms.map((room) => {
    const override = input.dragOverrides[room.id];
    const useOverride = override && override.baseX === room.x && override.baseY === room.y;
    const isSelected = room.id === input.selectedRoomId || room.id === input.activeInvasionRoomId;

    return {
      id: room.id,
      type: 'room',
      position: useOverride ? { x: override.x, y: override.y } : { x: room.x, y: room.y },
      width: ROOM_W,
      height: ROOM_H,
      // React Flow 13 clears internal handleBounds on controlled updates when userNode.measured is omitted.
      measured: { width: ROOM_W, height: ROOM_H },
      selected: isSelected,
      draggable: input.editable,
      dragging: input.draggingRoomIds.has(room.id),
      ariaLabel: room.name,
      data: {
        name: room.name,
        tilt: room.tilt,
        isBuilding: room.isBuilding,
        isVisited: visitedSet.has(room.id),
        isSelected,
        editable: input.editable,
        glyphFile: room.glyphFile,
        featureTokens: room.featureTokens,
        packs: input.packs.filter((p) => p.roomId === room.id),
        invaders: room.id === input.activeInvasionRoomId ? input.invaderTokens : [],
      },
    };
  });
}

/** Convert dungeon corridor links into React Flow corridor edges. */
export function buildFlowEdges(input: {
  links: readonly MapLinkItem[];
  visitedRoomIds: readonly string[];
  selectedEdgeId: string | null;
  editable: boolean;
  onDeleteLink?: (linkId: string) => void;
}): DungeonCorridorFlowEdge[] {
  const traversed = buildTraversedEdgeKeys(input.visitedRoomIds);

  return input.links.map((link) => ({
    id: link.id,
    type: 'corridor',
    source: link.fromRoomId,
    target: link.toRoomId,
    selected: link.id === input.selectedEdgeId,
    selectable: input.editable,
    focusable: input.editable,
    data: {
      isTraversed: traversed.has(undirectedEdgeKey(link.fromRoomId, link.toRoomId)),
      editable: input.editable,
      onDelete: input.onDeleteLink,
    },
  }));
}

/** Index map rooms by id for O(1) drag and move lookups. */
export function indexRoomsById(rooms: readonly MapRoomItem[]): Map<string, MapRoomItem> {
  return new Map(rooms.map((room) => [room.id, room]));
}

/** Merge React Flow position changes into optimistic room drag overrides; returns prev if unchanged. */
export function applyPositionChanges(
  prev: Readonly<Record<string, RoomDragOverride>>,
  changes: NodeChangeset<DungeonRoomFlowNode>,
  roomById: ReadonlyMap<string, MapRoomItem>
): Readonly<Record<string, RoomDragOverride>> {
  const positionChanges = changes
    .getByType('position')
    .filter((change) => change.position !== undefined);
  if (positionChanges.length === 0) {
    return prev;
  }

  const next: Record<string, RoomDragOverride> = { ...prev };
  for (const change of positionChanges) {
    const base = roomById.get(change.id);
    if (base && change.position) {
      next[change.id] = {
        x: change.position.x,
        y: change.position.y,
        baseX: base.x,
        baseY: base.y,
      };
    }
  }
  return next;
}

function roomsCollide(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  gap: number
): boolean {
  return Math.abs(ax - bx) < ROOM_W + gap && Math.abs(ay - by) < ROOM_H + gap;
}

/** Find the nearest integer position for a dropped room that keeps at least gap px clear of every other room. */
export function resolveNonOverlappingPosition(
  movedId: string,
  candidate: { x: number; y: number },
  rooms: readonly { id: string; x: number; y: number }[],
  gap: number = ROOM_COLLISION_GAP
): { x: number; y: number } {
  const startX = Math.round(candidate.x);
  const startY = Math.round(candidate.y);
  const others = rooms.filter((r) => r.id !== movedId);
  if (others.length === 0) {
    return { x: startX, y: startY };
  }

  const visited = new Set<string>([`${startX},${startY}`]);
  const queue: Array<{ x: number; y: number; distSq: number }> = [
    { x: startX, y: startY, distSq: 0 },
  ];

  const enqueue = (x: number, y: number) => {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const key = `${rx},${ry}`;
    if (visited.has(key)) {
      return;
    }
    visited.add(key);
    const dx = rx - startX;
    const dy = ry - startY;
    queue.push({ x: rx, y: ry, distSq: dx * dx + dy * dy });
  };

  for (let steps = 0; steps < MAX_COLLISION_STEPS && queue.length > 0; steps += 1) {
    let bestIdx = 0;
    for (let i = 1; i < queue.length; i += 1) {
      const curr = queue[i];
      const best = queue[bestIdx];
      if (
        curr &&
        best &&
        (curr.distSq < best.distSq ||
          (curr.distSq === best.distSq &&
            (curr.x < best.x || (curr.x === best.x && curr.y < best.y))))
      ) {
        bestIdx = i;
      }
    }
    const [current] = queue.splice(bestIdx, 1);
    if (!current) {
      break;
    }

    const blocker = others.find((o) => roomsCollide(current.x, current.y, o.x, o.y, gap));
    if (!blocker) {
      return { x: current.x, y: current.y };
    }

    enqueue(blocker.x - ROOM_W - gap, current.y);
    enqueue(blocker.x + ROOM_W + gap, current.y);
    enqueue(current.x, blocker.y - ROOM_H - gap);
    enqueue(current.x, blocker.y + ROOM_H + gap);
  }

  const maxRight = Math.max(...others.map((o) => o.x));
  return { x: Math.round(maxRight + ROOM_W + gap), y: startY };
}

/** Return rounded room coordinates when a dragged room resolved to a new position, else null. */
export function resolveRoomMove(
  roomId: string,
  target: { x: number; y: number },
  roomById: ReadonlyMap<string, MapRoomItem>
): { roomId: string; x: number; y: number } | null {
  const base = roomById.get(roomId);
  const x = Math.round(target.x);
  const y = Math.round(target.y);
  if (!base || (base.x === x && base.y === y)) {
    return null;
  }
  return { roomId, x, y };
}

/** Validate a React Flow connection between two distinct dungeon rooms. */
export function resolveRoomConnection(
  connection: Connection
): { fromRoomId: string; toRoomId: string } | null {
  if (!connection.source || !connection.target || connection.source === connection.target) {
    return null;
  }
  return { fromRoomId: connection.source, toRoomId: connection.target };
}

/** Convert dungeon rooms and active drag overrides into geometry RoomBox inputs. */
export function buildGeometryRooms(
  rooms: readonly MapRoomItem[],
  dragOverrides: Readonly<Record<string, RoomDragOverride>>
): RoomBox[] {
  return rooms.map((room) => {
    const override = dragOverrides[room.id];
    const useOverride = override && override.baseX === room.x && override.baseY === room.y;
    return {
      id: room.id,
      x: useOverride ? override.x : room.x,
      y: useOverride ? override.y : room.y,
      tilt: room.tilt ?? 0,
    };
  });
}

/** Convert dungeon corridor links into geometry CorridorLink inputs. */
export function buildGeometryLinks(links: readonly MapLinkItem[]): CorridorLink[] {
  return links.map((link) => ({
    id: link.id,
    source: link.fromRoomId,
    target: link.toRoomId,
  }));
}

/** Snap a stopped room's drag override to its resolved coordinates (or clear if back at base). */
export function settleDragOverride(
  prev: Readonly<Record<string, RoomDragOverride>>,
  roomId: string,
  target: { x: number; y: number },
  roomById: ReadonlyMap<string, MapRoomItem>
): Readonly<Record<string, RoomDragOverride>> {
  const base = roomById.get(roomId);
  if (!base) {
    return prev;
  }
  const x = Math.round(target.x);
  const y = Math.round(target.y);
  if (x === base.x && y === base.y) {
    if (!prev[roomId]) {
      return prev;
    }
    const next = { ...prev };
    delete next[roomId];
    return next;
  }
  return {
    ...prev,
    [roomId]: { x, y, baseX: base.x, baseY: base.y },
  };
}

/** Toggle selected corridor edge id on click. */
export function toggleSelectedEdge(current: string | null, clickedId: string): string | null {
  return current === clickedId ? null : clickedId;
}
