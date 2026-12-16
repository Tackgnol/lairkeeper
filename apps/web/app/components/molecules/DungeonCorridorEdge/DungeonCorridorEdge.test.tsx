// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import type { EdgeProps, InternalNode } from '@xyflow/react';
import { Position } from '@xyflow/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { computeMapGeometry } from '../../../lib/dungeon-geometry/dungeon-geometry';
import { MapGeometryContext } from '../../../lib/dungeon-geometry/map-geometry-context';
import * as inkModule from '../../../lib/ink/ink';
import { DungeonCorridorEdge } from './DungeonCorridorEdge';
import type { DungeonCorridorFlowEdge } from './DungeonCorridorEdge.models';

const mockNodes = vi.hoisted(() => ({
  byId: {} as Record<string, InternalNode | undefined>,
}));

vi.mock('@xyflow/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@xyflow/react')>();
  return {
    ...actual,
    BaseEdge: ({ path }: { path: string }) => <path data-testid="base-edge" d={path} />,
    EdgeLabelRenderer: ({ children }: { children: React.ReactNode }) => <g>{children}</g>,
    useInternalNode: (id: string) => mockNodes.byId[id],
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  mockNodes.byId = {};
});

function makeInternalNode(id: string, x: number, y: number, dragging: boolean): InternalNode {
  return {
    id,
    position: { x, y },
    data: {},
    measured: { width: 168, height: 104 },
    dragging,
    internals: {
      positionAbsolute: { x, y },
      z: 0,
      userNode: { id, position: { x, y }, data: {} },
    },
  } as InternalNode;
}

function makeEdgeProps(): EdgeProps<DungeonCorridorFlowEdge> {
  return {
    id: 'link-1',
    source: 'room-a',
    target: 'room-b',
    sourceX: 84,
    sourceY: 52,
    targetX: 484,
    targetY: 202,
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
    selected: false,
    data: { isTraversed: false, editable: true },
  } as EdgeProps<DungeonCorridorFlowEdge>;
}

const sampleMapGeometry = computeMapGeometry(
  [
    { id: 'room-a', x: 0, y: 0, tilt: 0 },
    { id: 'room-b', x: 400, y: 150, tilt: 0 },
  ],
  [{ id: 'link-1', source: 'room-a', target: 'room-b' }]
);

describe('DungeonCorridorEdge geometry, dragging, and fallback (Step 8.2)', () => {
  it('renders BaseEdge + floor + rails with geometry and produces identical d strings across renders', () => {
    mockNodes.byId = {
      'room-a': makeInternalNode('room-a', 0, 0, false),
      'room-b': makeInternalNode('room-b', 400, 150, false),
    };

    const first = render(
      <MapGeometryContext.Provider value={sampleMapGeometry}>
        <svg>
          <DungeonCorridorEdge {...makeEdgeProps()} />
        </svg>
      </MapGeometryContext.Provider>
    );

    const group = first.container.querySelector('g[data-ink]');
    expect(group?.getAttribute('data-ink')).toBe('rough');
    expect(first.container.querySelector('[data-testid="base-edge"]')).not.toBeNull();
    expect(first.container.querySelectorAll('path.wo-ink-fill-paper')).toHaveLength(1);
    expect(first.container.querySelectorAll('path.wo-ink-stroke-ink')).toHaveLength(2);

    const firstDs = Array.from(first.container.querySelectorAll('path')).map((el) =>
      el.getAttribute('d')
    );
    first.unmount();

    const second = render(
      <MapGeometryContext.Provider value={sampleMapGeometry}>
        <svg>
          <DungeonCorridorEdge {...makeEdgeProps()} />
        </svg>
      </MapGeometryContext.Provider>
    );
    const secondDs = Array.from(second.container.querySelectorAll('path')).map((el) =>
      el.getAttribute('d')
    );
    expect(secondDs).toEqual(firstDs);
  });

  it('calls no lib/ink function while an attached room is being dragged', () => {
    const inkCurveSpy = vi.spyOn(inkModule, 'inkCurve');
    const inkPolygonSpy = vi.spyOn(inkModule, 'inkPolygon');
    const inkPathSpy = vi.spyOn(inkModule, 'inkPath');
    const inkLineSpy = vi.spyOn(inkModule, 'inkLine');
    const inkRectSpy = vi.spyOn(inkModule, 'inkRect');

    mockNodes.byId = {
      'room-a': makeInternalNode('room-a', 0, 0, true),
      'room-b': makeInternalNode('room-b', 400, 150, false),
    };

    const view = render(
      <MapGeometryContext.Provider value={sampleMapGeometry}>
        <svg>
          <DungeonCorridorEdge {...makeEdgeProps()} />
        </svg>
      </MapGeometryContext.Provider>
    );

    expect(view.container.querySelector('g[data-ink]')?.getAttribute('data-ink')).toBe('clean');
    expect(inkCurveSpy).not.toHaveBeenCalled();
    expect(inkPolygonSpy).not.toHaveBeenCalled();
    expect(inkPathSpy).not.toHaveBeenCalled();
    expect(inkLineSpy).not.toHaveBeenCalled();
    expect(inkRectSpy).not.toHaveBeenCalled();

    expect(view.container.querySelectorAll('path.wo-ink-fill-paper')).toHaveLength(1);
    expect(view.container.querySelectorAll('path.wo-ink-stroke-ink')).toHaveLength(2);
  });

  it('renders the Part B fallback when mounted outside MapGeometryContext', () => {
    const inkPathSpy = vi.spyOn(inkModule, 'inkPath');
    const inkCurveSpy = vi.spyOn(inkModule, 'inkCurve');

    mockNodes.byId = {
      'room-a': makeInternalNode('room-a', 0, 0, false),
      'room-b': makeInternalNode('room-b', 400, 150, false),
    };

    const view = render(
      <svg>
        <DungeonCorridorEdge {...makeEdgeProps()} />
      </svg>
    );

    expect(view.container.querySelector('path.wo-dmap__corridor-fill')).not.toBeNull();
    expect(view.container.querySelectorAll('path.wo-ink-stroke-ink')).toHaveLength(2);
    expect(inkPathSpy).toHaveBeenCalledTimes(2);
    expect(inkCurveSpy).not.toHaveBeenCalled();
  });

  it('skips Rough.js inkCurve for equal or sub-pixel geometry changes and rebuilds when moved by 1 px', () => {
    const inkCurveSpy = vi.spyOn(inkModule, 'inkCurve');
    mockNodes.byId = {
      'room-a': makeInternalNode('room-a', 0, 0, false),
      'room-b': makeInternalNode('room-b', 400, 150, false),
    };

    const initialGeo = computeMapGeometry(
      [
        { id: 'room-a', x: 0, y: 0, tilt: 0 },
        { id: 'room-b', x: 400, y: 150, tilt: 0 },
      ],
      [{ id: 'link-1', source: 'room-a', target: 'room-b' }]
    );

    const view = render(
      <MapGeometryContext.Provider value={initialGeo}>
        <svg>
          <DungeonCorridorEdge {...makeEdgeProps()} />
        </svg>
      </MapGeometryContext.Provider>
    );
    expect(inkCurveSpy).toHaveBeenCalledTimes(2);

    // New geometry object with equal values -> no additional Rough.js calls
    const equalGeo = computeMapGeometry(
      [
        { id: 'room-a', x: 0, y: 0, tilt: 0 },
        { id: 'room-b', x: 400, y: 150, tilt: 0 },
      ],
      [{ id: 'link-1', source: 'room-a', target: 'room-b' }]
    );
    view.rerender(
      <MapGeometryContext.Provider value={equalGeo}>
        <svg>
          <DungeonCorridorEdge {...makeEdgeProps()} />
        </svg>
      </MapGeometryContext.Provider>
    );
    expect(inkCurveSpy).toHaveBeenCalledTimes(2);

    // Sub-pixel jitter (0.2 px) -> same rounded geoKey, no additional Rough.js calls
    const jitterGeo = computeMapGeometry(
      [
        { id: 'room-a', x: 0.2, y: 0.2, tilt: 0 },
        { id: 'room-b', x: 400.2, y: 150.2, tilt: 0 },
      ],
      [{ id: 'link-1', source: 'room-a', target: 'room-b' }]
    );
    view.rerender(
      <MapGeometryContext.Provider value={jitterGeo}>
        <svg>
          <DungeonCorridorEdge {...makeEdgeProps()} />
        </svg>
      </MapGeometryContext.Provider>
    );
    expect(inkCurveSpy).toHaveBeenCalledTimes(2);

    // Moved by 1 px -> geoKey changes, two new calls (one per rail)
    const movedGeo = computeMapGeometry(
      [
        { id: 'room-a', x: 1, y: 0, tilt: 0 },
        { id: 'room-b', x: 400, y: 150, tilt: 0 },
      ],
      [{ id: 'link-1', source: 'room-a', target: 'room-b' }]
    );
    view.rerender(
      <MapGeometryContext.Provider value={movedGeo}>
        <svg>
          <DungeonCorridorEdge {...makeEdgeProps()} />
        </svg>
      </MapGeometryContext.Provider>
    );
    expect(inkCurveSpy).toHaveBeenCalledTimes(4);
  });
});
