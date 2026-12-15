// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import type { NodeProps } from '@xyflow/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MOUTH_HALF,
  ROOM_H,
  ROOM_W,
  WALL_GAP_DEPTH,
} from '../../../lib/dungeon-geometry/dungeon-geometry.constants';
import type { Doorway, MapGeometry } from '../../../lib/dungeon-geometry/dungeon-geometry.models';
import { MapGeometryContext } from '../../../lib/dungeon-geometry/map-geometry-context';
import { seedFrom } from '../../../lib/ink/ink';
import { DungeonRoomNode } from './DungeonRoomNode';
import type { DungeonRoomFlowNode } from './DungeonRoomNode.models';
import { buildRoomFrame } from './DungeonRoomNode.utils';

vi.mock('@xyflow/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@xyflow/react')>();
  return {
    ...actual,
    Handle: () => null,
  };
});

afterEach(() => {
  cleanup();
});

function makeNodeProps(): NodeProps<DungeonRoomFlowNode> {
  return {
    id: 'room-guard',
    type: 'room',
    selected: false,
    dragging: false,
    draggable: true,
    selectable: true,
    deletable: false,
    isConnectable: true,
    zIndex: 0,
    positionAbsoluteX: 0,
    positionAbsoluteY: 0,
    data: {
      name: 'Guard Post',
      tilt: 0.6,
      isBuilding: false,
      isVisited: false,
      isSelected: false,
      editable: true,
      glyphFile: 'tok-room-guard.png',
      featureTokens: [],
      packs: [],
      invaders: [],
    },
  } as NodeProps<DungeonRoomFlowNode>;
}

function makeGeometryWithDoorways(doorways: Doorway[]): MapGeometry {
  return {
    doorwaysByRoom: { 'room-guard': doorways },
    corridors: {},
  };
}

describe('DungeonRoomNode buildRoomFrame (Part B3.1)', () => {
  it('returns identical paths for the same seed and state', () => {
    const seed = seedFrom('room:guard_post');
    const state = { isBuilding: false, isVisited: false, isSelected: false };
    expect(buildRoomFrame(seed, state)).toEqual(buildRoomFrame(seed, state));
  });

  it('switching isSelected changes only stroke role and width while all path d values stay identical', () => {
    const seed = seedFrom('room:war_room');
    const unselected = buildRoomFrame(seed, {
      isBuilding: false,
      isVisited: false,
      isSelected: false,
    });
    const selected = buildRoomFrame(seed, {
      isBuilding: false,
      isVisited: false,
      isSelected: true,
    });

    expect(selected).toHaveLength(unselected.length);
    expect(selected.map((p) => p.d)).toEqual(unselected.map((p) => p.d));

    const unselectedOutline = unselected.find((p) => p.stroke !== 'none');
    const selectedOutline = selected.find((p) => p.stroke !== 'none');
    expect(unselectedOutline?.stroke).toBe('ink');
    expect(unselectedOutline?.strokeWidth).toBe(1.8);
    expect(selectedOutline?.stroke).toBe('blood');
    expect(selectedOutline?.strokeWidth).toBe(2.6);
  });

  it('uses dashed outline and no fill when isBuilding is true', () => {
    const seed = seedFrom('room:smithy');
    const building = buildRoomFrame(seed, {
      isBuilding: true,
      isVisited: false,
      isSelected: false,
    });

    expect(building).toHaveLength(1);
    expect(building[0]?.fill).toBe('none');
    expect(building[0]?.stroke).toBe('ink');
    expect(building[0]?.strokeDasharray).toBe('6 4');
  });
});

describe('DungeonRoomNode doorway mask (Step 8.2)', () => {
  const doorTop: Doorway = {
    corridorId: 'link-top',
    side: 'top',
    along: 84,
    local: { x: 84, y: 0 },
  };
  const doorRight: Doorway = {
    corridorId: 'link-right',
    side: 'right',
    along: 52,
    local: { x: ROOM_W, y: 52 },
  };

  it('renders one mask with two black rects at doorway positions and keeps wall d strings identical across 0, 1, and 2 doorways', () => {
    const props = makeNodeProps();

    const zero = render(
      <MapGeometryContext.Provider value={makeGeometryWithDoorways([])}>
        <DungeonRoomNode {...props} />
      </MapGeometryContext.Provider>
    );
    const zeroWallDs = Array.from(zero.container.querySelectorAll('g[mask] path')).map((el) =>
      el.getAttribute('d')
    );
    expect(zeroWallDs.length).toBeGreaterThan(0);
    zero.unmount();

    const one = render(
      <MapGeometryContext.Provider value={makeGeometryWithDoorways([doorTop])}>
        <DungeonRoomNode {...props} />
      </MapGeometryContext.Provider>
    );
    const oneWallDs = Array.from(one.container.querySelectorAll('g[mask] path')).map((el) =>
      el.getAttribute('d')
    );
    expect(oneWallDs).toEqual(zeroWallDs);
    one.unmount();

    const two = render(
      <MapGeometryContext.Provider value={makeGeometryWithDoorways([doorTop, doorRight])}>
        <DungeonRoomNode {...props} />
      </MapGeometryContext.Provider>
    );
    const masks = two.container.querySelectorAll('mask');
    expect(masks).toHaveLength(1);

    const blackRects = Array.from(masks[0]!.querySelectorAll('rect[fill="black"]'));
    expect(blackRects).toHaveLength(2);

    // Top doorway: centred at (84, 0), width 2*MOUTH_HALF, height WALL_GAP_DEPTH
    expect(Number(blackRects[0]!.getAttribute('x'))).toBe(84 - MOUTH_HALF);
    expect(Number(blackRects[0]!.getAttribute('y'))).toBe(-WALL_GAP_DEPTH / 2);
    expect(Number(blackRects[0]!.getAttribute('width'))).toBe(2 * MOUTH_HALF);
    expect(Number(blackRects[0]!.getAttribute('height'))).toBe(WALL_GAP_DEPTH);

    // Right doorway: centred at (ROOM_W, 52), width WALL_GAP_DEPTH, height 2*MOUTH_HALF
    expect(Number(blackRects[1]!.getAttribute('x'))).toBe(ROOM_W - WALL_GAP_DEPTH / 2);
    expect(Number(blackRects[1]!.getAttribute('y'))).toBe(52 - MOUTH_HALF);
    expect(Number(blackRects[1]!.getAttribute('width'))).toBe(WALL_GAP_DEPTH);
    expect(Number(blackRects[1]!.getAttribute('height'))).toBe(2 * MOUTH_HALF);

    // SVG uses real 168x104 pixel viewBox without stretch
    const svg = two.container.querySelector('svg.wo-ink-layer');
    expect(svg?.getAttribute('viewBox')).toBe(`0 0 ${ROOM_W} ${ROOM_H}`);
    expect(svg?.classList.contains('wo-ink-stretch')).toBe(false);

    const twoWallDs = Array.from(two.container.querySelectorAll('g[mask] path')).map((el) =>
      el.getAttribute('d')
    );
    expect(twoWallDs).toEqual(zeroWallDs);
  });
});
