import {
  CORNER_CLEAR,
  CURVE_K_FACTOR,
  CURVE_K_MAX,
  CURVE_K_MIN,
  DOOR_BIAS,
  DOOR_SPACING,
  FLARE_ZONE,
  MOUTH_HALF,
  RAIL_HALF,
  RAIL_SAMPLES,
  ROOM_H,
  ROOM_W,
  STRAIGHT_FALLBACK_DIST,
} from './dungeon-geometry.constants';
import type {
  CorridorEnd,
  CorridorGeometry,
  CorridorLink,
  CorridorShape,
  Doorway,
  MapGeometry,
  RoomBox,
  Side,
  Vec,
} from './dungeon-geometry.models';

const SIDES: readonly Side[] = ['top', 'right', 'bottom', 'left'];
const DEG_TO_RAD = Math.PI / 180;
const DERIVATIVE_EPS = 1e-6;

interface PendingDoor {
  corridorId: string;
  end: 'a' | 'b';
  side: Side;
  along: number;
}

function compareAscii(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function roundTenth(value: number): number {
  const rounded = Math.round(value * 10) / 10;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function sideLength(side: Side): number {
  return side === 'top' || side === 'bottom' ? ROOM_W : ROOM_H;
}

function localNormal(side: Side): Vec {
  switch (side) {
    case 'top':
      return { x: 0, y: -1 };
    case 'right':
      return { x: 1, y: 0 };
    case 'bottom':
      return { x: 0, y: 1 };
    case 'left':
      return { x: -1, y: 0 };
  }
}

function localWallDirection(side: Side): Vec {
  return side === 'top' || side === 'bottom' ? { x: 1, y: 0 } : { x: 0, y: 1 };
}

function localDoorPoint(side: Side, along: number): Vec {
  switch (side) {
    case 'top':
      return { x: along, y: 0 };
    case 'right':
      return { x: ROOM_W, y: along };
    case 'bottom':
      return { x: along, y: ROOM_H };
    case 'left':
      return { x: 0, y: along };
  }
}

/** Rotate a 2D vector in screen coordinates (y down) matching CSS rotate(θdeg). */
function rotate(v: Vec, radians: number): Vec {
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return {
    x: v.x * cos - v.y * sin,
    y: v.x * sin + v.y * cos,
  };
}

function pickSide(room: RoomBox, other: RoomBox): { side: Side; along: number } {
  const dx = other.x + ROOM_W / 2 - (room.x + ROOM_W / 2);
  const dy = other.y + ROOM_H / 2 - (room.y + ROOM_H / 2);

  let side: Side;
  if (Math.abs(dx) * ROOM_H >= Math.abs(dy) * ROOM_W) {
    side = dx >= 0 ? 'right' : 'left';
  } else {
    side = dy >= 0 ? 'bottom' : 'top';
  }

  const along =
    side === 'top' || side === 'bottom'
      ? clamp(ROOM_W / 2 + dx * DOOR_BIAS, CORNER_CLEAR, ROOM_W - CORNER_CLEAR)
      : clamp(ROOM_H / 2 + dy * DOOR_BIAS, CORNER_CLEAR, ROOM_H - CORNER_CLEAR);

  return { side, along };
}

function spaceDoorsOnSide(doors: PendingDoor[], side: Side): void {
  doors.sort((a, b) => a.along - b.along || compareAscii(a.corridorId, b.corridorId));
  if (doors.length === 0) {
    return;
  }

  const len = sideLength(side);
  const minPos = CORNER_CLEAR;
  const maxPos = len - CORNER_CLEAR;

  for (let i = 1; i < doors.length; i += 1) {
    const prev = doors[i - 1];
    const curr = doors[i];
    if (prev && curr) {
      curr.along = Math.max(curr.along, prev.along + DOOR_SPACING);
    }
  }

  const last = doors[doors.length - 1];
  if (last && last.along > maxPos) {
    last.along = maxPos;
    for (let i = doors.length - 2; i >= 0; i -= 1) {
      const curr = doors[i];
      const next = doors[i + 1];
      if (curr && next) {
        curr.along = Math.min(curr.along, next.along - DOOR_SPACING);
      }
    }
  }

  const first = doors[0];
  if (first && first.along < minPos) {
    const n = doors.length;
    if (n === 1) {
      first.along = len / 2;
    } else {
      const span = maxPos - minPos;
      for (let i = 0; i < n; i += 1) {
        const door = doors[i];
        if (door) {
          door.along = minPos + (i * span) / (n - 1);
        }
      }
    }
  }
}

function toMapEnd(room: RoomBox, side: Side, local: Vec): CorridorEnd {
  const theta = room.tilt * DEG_TO_RAD;
  const cx = ROOM_W / 2;
  const cy = ROOM_H / 2;
  const offset = rotate({ x: local.x - cx, y: local.y - cy }, theta);

  return {
    point: {
      x: room.x + cx + offset.x,
      y: room.y + cy + offset.y,
    },
    normal: rotate(localNormal(side), theta),
    along: rotate(localWallDirection(side), theta),
  };
}

function unrotatedBoxesOverlap(a: RoomBox, b: RoomBox): boolean {
  return (
    a.x < b.x + ROOM_W &&
    b.x < a.x + ROOM_W &&
    a.y < b.y + ROOM_H &&
    b.y < a.y + ROOM_H
  );
}

/** Deterministically compute room doorways (room-local) and corridor endpoints (map-space). */
export function computeMapGeometry(
  rooms: readonly RoomBox[],
  links: readonly CorridorLink[]
): MapGeometry {
  const sortedRooms = [...rooms].sort((a, b) => compareAscii(a.id, b.id));
  const roomById = new Map<string, RoomBox>(sortedRooms.map((r) => [r.id, r]));
  const sortedLinks = [...links].sort((a, b) => compareAscii(a.id, b.id));

  const pendingByRoom = new Map<string, Record<Side, PendingDoor[]>>();
  for (const room of sortedRooms) {
    pendingByRoom.set(room.id, { top: [], right: [], bottom: [], left: [] });
  }

  const validLinks: CorridorLink[] = [];
  for (const link of sortedLinks) {
    const src = roomById.get(link.source);
    const dst = roomById.get(link.target);
    if (!src || !dst) {
      continue;
    }
    const srcSides = pendingByRoom.get(src.id);
    const dstSides = pendingByRoom.get(dst.id);
    if (!srcSides || !dstSides) {
      continue;
    }
    validLinks.push(link);

    const srcChoice = pickSide(src, dst);
    srcSides[srcChoice.side].push({
      corridorId: link.id,
      end: 'a',
      side: srcChoice.side,
      along: srcChoice.along,
    });

    const dstChoice = pickSide(dst, src);
    dstSides[dstChoice.side].push({
      corridorId: link.id,
      end: 'b',
      side: dstChoice.side,
      along: dstChoice.along,
    });
  }

  const doorwaysByRoom: Record<string, Doorway[]> = {};
  const endsByCorridor = new Map<string, { a?: CorridorEnd; b?: CorridorEnd }>();

  for (const room of sortedRooms) {
    const roomDoorways: Doorway[] = [];
    const bySide = pendingByRoom.get(room.id);
    if (!bySide) {
      doorwaysByRoom[room.id] = roomDoorways;
      continue;
    }

    for (const side of SIDES) {
      const doors = bySide[side];
      spaceDoorsOnSide(doors, side);
      for (const door of doors) {
        const local = localDoorPoint(side, door.along);
        roomDoorways.push({
          corridorId: door.corridorId,
          side,
          along: door.along,
          local,
        });

        let pair = endsByCorridor.get(door.corridorId);
        if (!pair) {
          pair = {};
          endsByCorridor.set(door.corridorId, pair);
        }
        pair[door.end] = toMapEnd(room, side, local);
      }
    }

    doorwaysByRoom[room.id] = roomDoorways;
  }

  const corridors: Record<string, CorridorGeometry> = {};
  for (const link of validLinks) {
    const pair = endsByCorridor.get(link.id);
    const src = roomById.get(link.source);
    const dst = roomById.get(link.target);
    if (!pair?.a || !pair.b || !src || !dst) {
      continue;
    }

    const dist = Math.hypot(pair.b.point.x - pair.a.point.x, pair.b.point.y - pair.a.point.y);
    const straight = dist < STRAIGHT_FALLBACK_DIST || unrotatedBoxesOverlap(src, dst);

    corridors[link.id] = {
      corridorId: link.id,
      a: pair.a,
      b: pair.b,
      straight,
    };
  }

  return { doorwaysByRoom, corridors };
}

/** Build the bezier centre path, flared left/right rail samples, and closed floor polygon for one corridor. */
export function buildCorridorShape(g: CorridorGeometry): CorridorShape {
  const p0 = g.a.point;
  const p3 = g.b.point;

  if (g.straight) {
    const vx = p3.x - p0.x;
    const vy = p3.y - p0.y;
    const vLen = Math.hypot(vx, vy);
    const u: Vec = vLen < DERIVATIVE_EPS ? g.a.normal : { x: vx / vLen, y: vy / vLen };
    const n: Vec = { x: -u.y, y: u.x };

    const dotA = n.x * g.a.along.x + n.y * g.a.along.y;
    const sA = dotA < 0 ? -1 : 1;
    const dotB = n.x * g.b.along.x + n.y * g.b.along.y;
    const sB = dotB < 0 ? -1 : 1;

    const aDx = g.a.along.x * MOUTH_HALF * sA;
    const aDy = g.a.along.y * MOUTH_HALF * sA;
    const bDx = g.b.along.x * MOUTH_HALF * sB;
    const bDy = g.b.along.y * MOUTH_HALF * sB;

    const l0: [number, number] = [p0.x + aDx, p0.y + aDy];
    const r0: [number, number] = [p0.x - aDx, p0.y - aDy];
    const l1: [number, number] = [p3.x + bDx, p3.y + bDy];
    const r1: [number, number] = [p3.x - bDx, p3.y - bDy];
    const centre = `M ${roundTenth(p0.x)} ${roundTenth(p0.y)} L ${roundTenth(p3.x)} ${roundTenth(p3.y)}`;
    return {
      centre,
      left: [l0, l1],
      right: [r0, r1],
      floor: [l0, l1, r1, r0],
    };
  }

  const dist = Math.hypot(p3.x - p0.x, p3.y - p0.y);
  const k = clamp(dist * CURVE_K_FACTOR, CURVE_K_MIN, CURVE_K_MAX);
  const p1: Vec = {
    x: p0.x + g.a.normal.x * k,
    y: p0.y + g.a.normal.y * k,
  };
  const p2: Vec = {
    x: p3.x + g.b.normal.x * k,
    y: p3.y + g.b.normal.y * k,
  };

  const centre =
    `M ${roundTenth(p0.x)} ${roundTenth(p0.y)} ` +
    `C ${roundTenth(p1.x)} ${roundTenth(p1.y)} ` +
    `${roundTenth(p2.x)} ${roundTenth(p2.y)} ` +
    `${roundTenth(p3.x)} ${roundTenth(p3.y)}`;

  const left: [number, number][] = [];
  const right: [number, number][] = [];
  let prevTangent: Vec = g.a.normal;
  let firstNormal: Vec = { x: -g.a.normal.y, y: g.a.normal.x };
  let lastNormal: Vec = firstNormal;

  for (let i = 0; i <= RAIL_SAMPLES; i += 1) {
    const t = i / RAIL_SAMPLES;
    const u = 1 - t;
    const uu = u * u;
    const tt = t * t;

    const bx = uu * u * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + tt * t * p3.x;
    const by = uu * u * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + tt * t * p3.y;

    const dxdt =
      3 * uu * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * tt * (p3.x - p2.x);
    const dydt =
      3 * uu * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * tt * (p3.y - p2.y);

    const derivLen = Math.hypot(dxdt, dydt);
    const tangent: Vec =
      derivLen < DERIVATIVE_EPS
        ? i === 0
          ? g.a.normal
          : prevTangent
        : { x: dxdt / derivLen, y: dydt / derivLen };
    prevTangent = tangent;

    const normal: Vec = { x: -tangent.y, y: tangent.x };
    if (i === 0) {
      firstNormal = normal;
    }
    if (i === RAIL_SAMPLES) {
      lastNormal = normal;
    }

    const edgeT = Math.min(t, 1 - t);
    const flare = Math.max(0, (FLARE_ZONE - edgeT) / FLARE_ZONE);
    const halfW = RAIL_HALF + (MOUTH_HALF - RAIL_HALF) * flare;

    left.push([bx + normal.x * halfW, by + normal.y * halfW]);
    right.push([bx - normal.x * halfW, by - normal.y * halfW]);
  }

  const dotA = firstNormal.x * g.a.along.x + firstNormal.y * g.a.along.y;
  const sA = dotA < 0 ? -1 : 1;
  left[0] = [p0.x + g.a.along.x * MOUTH_HALF * sA, p0.y + g.a.along.y * MOUTH_HALF * sA];
  right[0] = [p0.x - g.a.along.x * MOUTH_HALF * sA, p0.y - g.a.along.y * MOUTH_HALF * sA];

  const dotB = lastNormal.x * g.b.along.x + lastNormal.y * g.b.along.y;
  const sB = dotB < 0 ? -1 : 1;
  left[RAIL_SAMPLES] = [
    p3.x + g.b.along.x * MOUTH_HALF * sB,
    p3.y + g.b.along.y * MOUTH_HALF * sB,
  ];
  right[RAIL_SAMPLES] = [
    p3.x - g.b.along.x * MOUTH_HALF * sB,
    p3.y - g.b.along.y * MOUTH_HALF * sB,
  ];

  const floor: [number, number][] = [...left, ...[...right].reverse()];
  return { centre, left, right, floor };
}
