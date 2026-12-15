// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { ROOM_H, ROOM_W } from '../../../lib/dungeon-geometry/dungeon-geometry.constants';
import { resolveNonOverlappingPosition } from './DungeonMap.utils';

describe('DungeonMap resolveNonOverlappingPosition', () => {
  const gap = 28;

  it('keeps the dropped position unchanged when clear of all other rooms', () => {
    const rooms = [
      { id: 'a', x: 0, y: 0 },
      { id: 'b', x: 300, y: 0 },
    ];
    expect(resolveNonOverlappingPosition('a', { x: 20, y: 150 }, rooms, gap)).toEqual({
      x: 20,
      y: 150,
    });
  });

  it('nudges a dropped room to the nearest clear side when overlapping one neighbor', () => {
    const rooms = [
      { id: 'a', x: 0, y: 0 },
      { id: 'b', x: 300, y: 200 },
    ];

    // Dropped closer to right edge of b -> snaps to right of b with gap
    expect(resolveNonOverlappingPosition('a', { x: 380, y: 200 }, rooms, gap)).toEqual({
      x: 300 + ROOM_W + gap,
      y: 200,
    });

    // Dropped slightly above b -> snaps above b with gap
    expect(resolveNonOverlappingPosition('a', { x: 300, y: 170 }, rooms, gap)).toEqual({
      x: 300,
      y: 200 - ROOM_H - gap,
    });
  });

  it('avoids secondary collisions when the nearest side is occupied by another room', () => {
    const stepX = ROOM_W + gap;
    const rooms = [
      { id: 'moved', x: 0, y: 0 },
      { id: 'center', x: 300, y: 200 },
      { id: 'right', x: 300 + stepX, y: 200 },
    ];

    // Dropped slightly right of center; pushing right hits 'right', so it resolves above/below cleanly
    const resolved = resolveNonOverlappingPosition('moved', { x: 340, y: 205 }, rooms, gap);

    for (const other of rooms.filter((r) => r.id !== 'moved')) {
      const collides =
        Math.abs(resolved.x - other.x) < ROOM_W + gap &&
        Math.abs(resolved.y - other.y) < ROOM_H + gap;
      expect(collides).toBe(false);
    }
    expect(resolved).toEqual({ x: 340, y: 200 + ROOM_H + gap });
  });

  it('keeps the room clear of all demo neighbors when dragged between upper and lower lanes', () => {
    const demoRooms = [
      { id: 'entrance', x: 20, y: 200 },
      { id: 'guard', x: 244, y: 200 },
      { id: 'clair', x: 244, y: 32 },
      { id: 'prison', x: 244, y: 368 },
      { id: 'pit', x: 468, y: 66 },
      { id: 'barracks', x: 468, y: 334 },
      { id: 'war', x: 692, y: 66 },
      { id: 'mlair', x: 692, y: 334 },
      { id: 'stair', x: 692, y: 200 },
      { id: 'sanctum', x: 916, y: 200 },
    ];

    // Dragging guard 150px right in the middle lane stays untouched (30px vertical clearance > 28px gap)
    expect(resolveNonOverlappingPosition('guard', { x: 394, y: 200 }, demoRooms, gap)).toEqual({
      x: 394,
      y: 200,
    });
  });
});
