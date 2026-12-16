// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { buildCorridorShape, computeMapGeometry } from './dungeon-geometry';
import {
  DOOR_SPACING,
  MOUTH_HALF,
  RAIL_HALF,
  RAIL_SAMPLES,
  ROOM_H,
  ROOM_W,
} from './dungeon-geometry.constants';
import type { CorridorEnd, CorridorLink, RoomBox, Vec } from './dungeon-geometry.models';

function dist(a: [number, number] | Vec, b: [number, number] | Vec): number {
  const ax = Array.isArray(a) ? a[0] : a.x;
  const ay = Array.isArray(a) ? a[1] : a.y;
  const bx = Array.isArray(b) ? b[0] : b.x;
  const by = Array.isArray(b) ? b[1] : b.y;
  return Math.hypot(ax - bx, ay - by);
}

function rotatePointAround(p: Vec, center: Vec, degrees: number): Vec {
  const rad = (degrees * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = p.x - center.x;
  const dy = p.y - center.y;
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  };
}

function cross(o: [number, number], a: [number, number], b: [number, number]): number {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
}

function segmentsIntersect(
  a1: [number, number],
  a2: [number, number],
  b1: [number, number],
  b2: [number, number]
): boolean {
  const d1 = cross(b1, b2, a1);
  const d2 = cross(b1, b2, a2);
  const d3 = cross(a1, a2, b1);
  const d4 = cross(a1, a2, b2);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
    return true;
  }
  const onSeg = (p: [number, number], q: [number, number], r: [number, number]) =>
    q[0] <= Math.max(p[0], r[0]) &&
    q[0] >= Math.min(p[0], r[0]) &&
    q[1] <= Math.max(p[1], r[1]) &&
    q[1] >= Math.min(p[1], r[1]);
  if (d1 === 0 && onSeg(b1, a1, b2)) return true;
  if (d2 === 0 && onSeg(b1, a2, b2)) return true;
  if (d3 === 0 && onSeg(a1, b1, a2)) return true;
  if (d4 === 0 && onSeg(a1, b2, a2)) return true;
  return false;
}

function assertRailEndsMeetGap(
  leftPt: [number, number],
  rightPt: [number, number],
  end: CorridorEnd
): void {
  expect(dist(leftPt, end.point)).toBeCloseTo(MOUTH_HALF, 2);
  expect(dist(rightPt, end.point)).toBeCloseTo(MOUTH_HALF, 2);

  // Distance from the wall line passing through end.point with normal end.normal
  const leftOffWall = Math.abs(
    (leftPt[0] - end.point.x) * end.normal.x + (leftPt[1] - end.point.y) * end.normal.y
  );
  const rightOffWall = Math.abs(
    (rightPt[0] - end.point.x) * end.normal.x + (rightPt[1] - end.point.y) * end.normal.y
  );
  expect(leftOffWall).toBeLessThan(0.01);
  expect(rightOffWall).toBeLessThan(0.01);

  // Opposite sides of the door centre
  const midX = (leftPt[0] + rightPt[0]) / 2;
  const midY = (leftPt[1] + rightPt[1]) / 2;
  expect(Math.hypot(midX - end.point.x, midY - end.point.y)).toBeLessThan(0.01);
}

describe('dungeon-geometry', () => {
  const roomA: RoomBox = { id: 'A', x: 0, y: 0, tilt: 0 };

  it('1. picks the expected wall side based on room aspect ratio', () => {
    const rightCase = computeMapGeometry(
      [roomA, { id: 'B', x: 400, y: 0, tilt: 0 }],
      [{ id: 'c1', source: 'A', target: 'B' }]
    );
    expect(rightCase.doorwaysByRoom.A?.[0]?.side).toBe('right');
    expect(rightCase.doorwaysByRoom.B?.[0]?.side).toBe('left');

    const bottomCase = computeMapGeometry(
      [roomA, { id: 'B', x: 0, y: 300, tilt: 0 }],
      [{ id: 'c1', source: 'A', target: 'B' }]
    );
    expect(bottomCase.doorwaysByRoom.A?.[0]?.side).toBe('bottom');
    expect(bottomCase.doorwaysByRoom.B?.[0]?.side).toBe('top');

    // |dx|*ROOM_H = 300*104 = 31200 < |dy|*ROOM_W = 300*168 = 50400 -> bottom
    const diagCase = computeMapGeometry(
      [roomA, { id: 'B', x: 300, y: 300, tilt: 0 }],
      [{ id: 'c1', source: 'A', target: 'B' }]
    );
    expect(diagCase.doorwaysByRoom.A?.[0]?.side).toBe('bottom');
    expect(diagCase.doorwaysByRoom.B?.[0]?.side).toBe('top');
  });

  it('2. applies door bias and clamps within CORNER_CLEAR', () => {
    const centered = computeMapGeometry(
      [roomA, { id: 'B', x: 400, y: 0, tilt: 0 }],
      [{ id: 'c1', source: 'A', target: 'B' }]
    );
    expect(centered.doorwaysByRoom.A?.[0]?.along).toBe(52);

    const clamped = computeMapGeometry(
      [roomA, { id: 'B', x: 400, y: 1000, tilt: 0 }],
      [{ id: 'c1', source: 'A', target: 'B' }]
    );
    expect(clamped.doorwaysByRoom.A?.[0]?.side).toBe('bottom');
    expect(clamped.doorwaysByRoom.A?.[0]?.along).toBe(150);
  });

  it('3. spaces three doors on the right wall cleanly within [18, 86]', () => {
    const rooms: RoomBox[] = [
      roomA,
      { id: 'B1', x: 400, y: -10, tilt: 0 },
      { id: 'B2', x: 400, y: 0, tilt: 0 },
      { id: 'B3', x: 400, y: 10, tilt: 0 },
    ];
    const links: CorridorLink[] = [
      { id: 'c1', source: 'A', target: 'B1' },
      { id: 'c2', source: 'A', target: 'B2' },
      { id: 'c3', source: 'A', target: 'B3' },
    ];
    const geo = computeMapGeometry(rooms, links);
    const doors = geo.doorwaysByRoom.A ?? [];
    expect(doors).toHaveLength(3);
    expect(doors.every((d) => d.side === 'right')).toBe(true);

    const alongs = doors.map((d) => d.along);
    expect(alongs[0]!).toBeGreaterThanOrEqual(18);
    expect(alongs[2]!).toBeLessThanOrEqual(86);
    expect(alongs[1]! - alongs[0]!).toBeGreaterThanOrEqual(DOOR_SPACING);
    expect(alongs[2]! - alongs[1]!).toBeGreaterThanOrEqual(DOOR_SPACING);
    expect(alongs[0]!).toBeLessThan(alongs[1]!);
    expect(alongs[1]!).toBeLessThan(alongs[2]!);
  });

  it('4. produces deep-equal geometry regardless of rooms and links input order', () => {
    const rooms: RoomBox[] = [
      { id: 'r1', x: 0, y: 0, tilt: -0.5 },
      { id: 'r2', x: 260, y: 40, tilt: 0.8 },
      { id: 'r3', x: 260, y: 240, tilt: -0.4 },
      { id: 'r4', x: 520, y: 120, tilt: 1.2 },
    ];
    const links: CorridorLink[] = [
      { id: 'l1', source: 'r1', target: 'r2' },
      { id: 'l2', source: 'r1', target: 'r3' },
      { id: 'l3', source: 'r2', target: 'r4' },
      { id: 'l4', source: 'r3', target: 'r4' },
    ];

    const first = computeMapGeometry(rooms, links);
    const shuffled = computeMapGeometry(
      [rooms[3]!, rooms[1]!, rooms[0]!, rooms[2]!],
      [links[2]!, links[0]!, links[3]!, links[1]!]
    );

    expect(shuffled).toEqual(first);
    expect(Object.keys(shuffled.doorwaysByRoom)).toEqual(Object.keys(first.doorwaysByRoom));
    expect(Object.keys(shuffled.corridors)).toEqual(Object.keys(first.corridors));
  });

  it('5. snaps rail endpoints to doorway jambs within 0.01 px across a 5-room fixture', () => {
    const rooms: RoomBox[] = [
      { id: 'hub', x: 260, y: 180, tilt: 0 },
      { id: 'west', x: 0, y: 180, tilt: 0 },
      { id: 'north', x: 260, y: 0, tilt: 0 },
      { id: 'east', x: 520, y: 140, tilt: 0 },
      { id: 'south', x: 320, y: 360, tilt: 0 },
    ];
    const links: CorridorLink[] = [
      { id: 'c1', source: 'west', target: 'hub' },
      { id: 'c2', source: 'hub', target: 'north' },
      { id: 'c3', source: 'hub', target: 'east' },
      { id: 'c4', source: 'hub', target: 'south' },
      { id: 'c5', source: 'east', target: 'south' },
    ];

    const geo = computeMapGeometry(rooms, links);
    for (const link of links) {
      const corridor = geo.corridors[link.id]!;
      expect(corridor.straight).toBe(false);
      const shape = buildCorridorShape(corridor);

      assertRailEndsMeetGap(shape.left[0]!, shape.right[0]!, corridor.a);
      assertRailEndsMeetGap(
        shape.left[shape.left.length - 1]!,
        shape.right[shape.right.length - 1]!,
        corridor.b
      );
    }
  });

  it('6. transforms tilted room doors accurately and keeps rails aligned in the room frame', () => {
    const tiltedA: RoomBox = { id: 'A', x: 0, y: 0, tilt: 3 };
    const roomB: RoomBox = { id: 'B', x: 400, y: 120, tilt: 0 };
    const geo = computeMapGeometry([tiltedA, roomB], [{ id: 'c1', source: 'A', target: 'B' }]);

    const doorA = geo.doorwaysByRoom.A![0]!;
    const corridor = geo.corridors.c1!;
    const centerA: Vec = { x: ROOM_W / 2, y: ROOM_H / 2 };

    const expected = rotatePointAround(doorA.local, centerA, 3);
    expect(corridor.a.point.x).toBeCloseTo(expected.x, 2);
    expect(corridor.a.point.y).toBeCloseTo(expected.y, 2);

    const shape = buildCorridorShape(corridor);
    const leftUnrotated = rotatePointAround(
      { x: shape.left[0]![0], y: shape.left[0]![1] },
      centerA,
      -3
    );
    const rightUnrotated = rotatePointAround(
      { x: shape.right[0]![0], y: shape.right[0]![1] },
      centerA,
      -3
    );

    const unrotatedEnd: CorridorEnd = {
      point: doorA.local,
      normal: { x: 1, y: 0 },
      along: { x: 0, y: 1 },
    };
    assertRailEndsMeetGap(
      [leftUnrotated.x, leftUnrotated.y],
      [rightUnrotated.x, rightUnrotated.y],
      unrotatedEnd
    );
  });

  it('7. exits walls at a right angle (t=0 matches a.normal, t=1 matches -b.normal)', () => {
    const rooms: RoomBox[] = [
      { id: 'A', x: 0, y: 0, tilt: 4 },
      { id: 'B', x: 380, y: 220, tilt: -5 },
    ];
    const geo = computeMapGeometry(rooms, [{ id: 'c1', source: 'A', target: 'B' }]);
    const corridor = geo.corridors.c1!;
    const shape = buildCorridorShape(corridor);

    const nums = shape.centre.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
    expect(nums).toHaveLength(8);
    const [p0x, p0y, p1x, p1y, p2x, p2y, p3x, p3y] = nums as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];

    const t0Len = Math.hypot(p1x - p0x, p1y - p0y);
    const t0 = { x: (p1x - p0x) / t0Len, y: (p1y - p0y) / t0Len };
    expect(t0.x).toBeCloseTo(corridor.a.normal.x, 2);
    expect(t0.y).toBeCloseTo(corridor.a.normal.y, 2);

    const t1Len = Math.hypot(p3x - p2x, p3y - p2y);
    const t1 = { x: (p3x - p2x) / t1Len, y: (p3y - p2y) / t1Len };
    expect(t1.x).toBeCloseTo(-corridor.b.normal.x, 2);
    expect(t1.y).toBeCloseTo(-corridor.b.normal.y, 2);
  });

  it('8. falls back to a straight corridor with no C command when rooms overlap', () => {
    const rooms: RoomBox[] = [roomA, { id: 'B', x: 80, y: 20, tilt: 0 }];
    const geo = computeMapGeometry(rooms, [{ id: 'c1', source: 'A', target: 'B' }]);
    const corridor = geo.corridors.c1!;
    expect(corridor.straight).toBe(true);

    const shape = buildCorridorShape(corridor);
    expect(shape.centre).not.toContain('C');
    expect(shape.centre).toContain('L');
    expect(shape.left).toHaveLength(2);
    expect(shape.right).toHaveLength(2);
    expect(shape.floor).toHaveLength(4);
  });

  it('9. flares from 2*MOUTH_HALF at both ends to 2*RAIL_HALF at t=0.5', () => {
    const rooms: RoomBox[] = [roomA, { id: 'B', x: 420, y: 180, tilt: 0 }];
    const geo = computeMapGeometry(rooms, [{ id: 'c1', source: 'A', target: 'B' }]);
    const shape = buildCorridorShape(geo.corridors.c1!);

    const mid = RAIL_SAMPLES / 2;
    expect(dist(shape.left[mid]!, shape.right[mid]!)).toBeCloseTo(2 * RAIL_HALF, 2);
    expect(dist(shape.left[0]!, shape.right[0]!)).toBeCloseTo(2 * MOUTH_HALF, 2);
    expect(dist(shape.left[RAIL_SAMPLES]!, shape.right[RAIL_SAMPLES]!)).toBeCloseTo(
      2 * MOUTH_HALF,
      2
    );
  });

  it('10. aligns both ends of a straight fallback to their own walls without crossing rails', () => {
    // Tilting B by 90 deg rotates its left wall horizontal in map space while A stays vertical,
    // and unrotated boxes (0,0) vs (150,-90) overlap so straight = true.
    const rooms: RoomBox[] = [
      { id: 'A', x: 0, y: 0, tilt: 0 },
      { id: 'B', x: 150, y: -90, tilt: 90 },
    ];
    const geo = computeMapGeometry(rooms, [{ id: 'c1', source: 'A', target: 'B' }]);
    const corridor = geo.corridors.c1!;
    expect(corridor.straight).toBe(true);
    expect(Math.abs(corridor.a.along.x)).not.toBe(Math.abs(corridor.b.along.x));

    const shape = buildCorridorShape(corridor);
    expect(shape.left).toHaveLength(2);
    expect(shape.right).toHaveLength(2);

    assertRailEndsMeetGap(shape.left[0]!, shape.right[0]!, corridor.a);
    assertRailEndsMeetGap(shape.left[1]!, shape.right[1]!, corridor.b);
    expect(segmentsIntersect(shape.left[0]!, shape.left[1]!, shape.right[0]!, shape.right[1]!)).toBe(
      false
    );
  });
});
