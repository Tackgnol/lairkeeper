import type { InternalNode } from '@xyflow/react';
import { buildCorridorShape } from '../../../lib/dungeon-geometry/dungeon-geometry';
import type {
  CorridorGeometry,
  CorridorShape,
} from '../../../lib/dungeon-geometry/dungeon-geometry.models';
import { inkCurve, inkPath, inkPolygon, seedFrom } from '../../../lib/ink/ink';
import type { InkPath, InkRole } from '../../../lib/ink/ink.models';
import type {
  CorridorRenderPlan,
  FallbackCorridorGeometry,
  NodeBox,
} from './DungeonCorridorEdge.models';

const DEFAULT_ROOM_WIDTH = 120;
const DEFAULT_ROOM_HEIGHT = 76;
const CORRIDOR_HALF_WIDTH = 6;
const CORRIDOR_STROKE_WIDTH = 2;
const BUILT_ROOM_INSET = 3;
const FLOOR_ROUGHNESS_SCALE = 0.5;
const WALL_BRIDGE_INSET = 2.5;

function roundPointHalf(n: number): number {
  const r = Math.round(n * 2) / 2;
  return Object.is(r, -0) ? 0 : r;
}

function roundNormalHundredth(n: number): number {
  const r = Math.round(n * 100) / 100;
  return Object.is(r, -0) ? 0 : r;
}

function roundTenth(n: number): number {
  const r = Math.round(n * 10) / 10;
  return Object.is(r, -0) ? 0 : r;
}

/** Build a stable geometry key rounded to 0.5 px (points) and 0.01 (normals). */
export function buildCorridorGeoKey(geo: CorridorGeometry): string {
  return [
    roundPointHalf(geo.a.point.x),
    roundPointHalf(geo.a.point.y),
    roundPointHalf(geo.b.point.x),
    roundPointHalf(geo.b.point.y),
    roundNormalHundredth(geo.a.normal.x),
    roundNormalHundredth(geo.a.normal.y),
    roundNormalHundredth(geo.b.normal.x),
    roundNormalHundredth(geo.b.normal.y),
    geo.straight ? '1' : '0',
  ].join(':');
}

/** Convert an ordered list of [x, y] points to a closed SVG polygon path (M … L … Z). */
export function polygonToPath(points: readonly [number, number][]): string {
  const first = points[0];
  if (!first) {
    return '';
  }
  const parts = [`M ${roundTenth(first[0])} ${roundTenth(first[1])}`];
  for (let i = 1; i < points.length; i += 1) {
    const pt = points[i];
    if (pt) {
      parts.push(`L ${roundTenth(pt[0])} ${roundTenth(pt[1])}`);
    }
  }
  parts.push('Z');
  return parts.join(' ');
}

/** Convert an ordered list of [x, y] points to an open SVG polyline path (M … L …). */
export function polylineToPath(points: readonly [number, number][]): string {
  const first = points[0];
  if (!first) {
    return '';
  }
  const parts = [`M ${roundTenth(first[0])} ${roundTenth(first[1])}`];
  for (let i = 1; i < points.length; i += 1) {
    const pt = points[i];
    if (pt) {
      parts.push(`L ${roundTenth(pt[0])} ${roundTenth(pt[1])}`);
    }
  }
  return parts.join(' ');
}

function corridorShapeMidpoint(shape: CorridorShape): { x: number; y: number } {
  const idx = Math.floor(shape.left.length / 2);
  const l = shape.left[idx] ?? shape.left[0] ?? [0, 0];
  const r = shape.right[idx] ?? shape.right[0] ?? [0, 0];
  return {
    x: (l[0] + r[0]) / 2,
    y: (l[1] + r[1]) / 2,
  };
}

function nodeBox(
  node: InternalNode | undefined,
  fallbackX: number,
  fallbackY: number
): NodeBox {
  if (!node) {
    return { cx: fallbackX, cy: fallbackY, halfW: 0, halfH: 0, isBuilding: false };
  }
  const width = node.measured.width ?? node.width ?? DEFAULT_ROOM_WIDTH;
  const height = node.measured.height ?? node.height ?? DEFAULT_ROOM_HEIGHT;
  const data = node.data as { isBuilding?: boolean } | undefined;
  return {
    cx: node.internals.positionAbsolute.x + width / 2,
    cy: node.internals.positionAbsolute.y + height / 2,
    halfW: width / 2,
    halfH: height / 2,
    isBuilding: Boolean(data?.isBuilding),
  };
}

function boundaryDistance(box: NodeBox, ux: number, uy: number): number {
  if (box.halfW <= 0 || box.halfH <= 0) {
    return 0;
  }
  const inset = box.isBuilding ? 0 : BUILT_ROOM_INSET;
  const hw = Math.max(0, box.halfW - inset);
  const hh = Math.max(0, box.halfH - inset);
  const tx = Math.abs(ux) > 1e-6 ? hw / Math.abs(ux) : Number.POSITIVE_INFINITY;
  const ty = Math.abs(uy) > 1e-6 ? hh / Math.abs(uy) : Number.POSITIVE_INFINITY;
  return Math.min(tx, ty);
}

/** Fallback Part B straight corridor geometry used only when no MapGeometryContext is present. */
export function computeCorridorGeometry(input: {
  sourceNode: InternalNode | undefined;
  targetNode: InternalNode | undefined;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
}): FallbackCorridorGeometry {
  const src = nodeBox(input.sourceNode, input.sourceX, input.sourceY);
  const dst = nodeBox(input.targetNode, input.targetX, input.targetY);
  const dx = dst.cx - src.cx;
  const dy = dst.cy - src.cy;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;

  const startOffset = boundaryDistance(src, ux, uy);
  const endOffset = boundaryDistance(dst, -ux, -uy);
  const canClip = startOffset + endOffset < len;

  const sx = canClip ? src.cx + ux * startOffset : src.cx;
  const sy = canClip ? src.cy + uy * startOffset : src.cy;
  const ex = canClip ? dst.cx - ux * endOffset : dst.cx;
  const ey = canClip ? dst.cy - uy * endOffset : dst.cy;

  const nx = -uy * CORRIDOR_HALF_WIDTH;
  const ny = ux * CORRIDOR_HALF_WIDTH;

  return {
    path: `M ${sx.toFixed(2)} ${sy.toFixed(2)} L ${ex.toFixed(2)} ${ey.toFixed(2)}`,
    wallA: `M ${(sx + nx).toFixed(2)} ${(sy + ny).toFixed(2)} L ${(ex + nx).toFixed(2)} ${(ey + ny).toFixed(2)}`,
    wallB: `M ${(sx - nx).toFixed(2)} ${(sy - ny).toFixed(2)} L ${(ex - nx).toFixed(2)} ${(ey - ny).toFixed(2)}`,
    midX: (sx + ex) / 2,
    midY: (sy + ey) / 2,
  };
}

/** Fallback Part B Rough.js double-wall ink paths when no MapGeometryContext is present. */
export function buildCorridorRoughPaths(
  wallA: string,
  wallB: string,
  seedA: number,
  seedB: number,
  stroke: InkRole
): InkPath[] {
  return [
    ...inkPath(wallA, { seed: seedA, stroke, fill: 'none', strokeWidth: CORRIDOR_STROKE_WIDTH }),
    ...inkPath(wallB, { seed: seedB, stroke, fill: 'none', strokeWidth: CORRIDOR_STROKE_WIDTH }),
  ];
}

/** Extend rendered rail and floor ends inward by WALL_BRIDGE_INSET to meet the 2px-inset room wall and paper fill cleanly. */
function bridgeShapeIntoWalls(shape: CorridorShape, geo: CorridorGeometry): CorridorShape {
  const l0 = shape.left[0];
  const r0 = shape.right[0];
  const lLast = shape.left[shape.left.length - 1];
  const rLast = shape.right[shape.right.length - 1];
  if (!l0 || !r0 || !lLast || !rLast) {
    return shape;
  }

  const ax = -geo.a.normal.x * WALL_BRIDGE_INSET;
  const ay = -geo.a.normal.y * WALL_BRIDGE_INSET;
  const bx = -geo.b.normal.x * WALL_BRIDGE_INSET;
  const by = -geo.b.normal.y * WALL_BRIDGE_INSET;

  const left: [number, number][] = [
    [l0[0] + ax, l0[1] + ay],
    ...shape.left,
    [lLast[0] + bx, lLast[1] + by],
  ];
  const right: [number, number][] = [
    [r0[0] + ax, r0[1] + ay],
    ...shape.right,
    [rLast[0] + bx, rLast[1] + by],
  ];
  const floor: [number, number][] = [...left, ...[...right].reverse()];

  return {
    centre: shape.centre,
    left,
    right,
    floor,
  };
}

/** Build the ordered render plan for a curved corridor (or its Part B fallback when geo is null). */
export function buildCorridorRenderPlan(input: {
  id: string;
  geo: CorridorGeometry | null;
  isDragging: boolean;
  selected: boolean;
  isTraversed: boolean;
  markerEnd?: string;
  sourceNode: InternalNode | undefined;
  targetNode: InternalNode | undefined;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
}): CorridorRenderPlan {
  if (!input.geo) {
    const fb = computeCorridorGeometry(input);
    const strokeRole: InkRole = input.selected ? 'blood' : 'ink';
    const paths: InkPath[] = input.isDragging
      ? [
          { d: fb.wallA, stroke: strokeRole, fill: 'none', strokeWidth: CORRIDOR_STROKE_WIDTH },
          { d: fb.wallB, stroke: strokeRole, fill: 'none', strokeWidth: CORRIDOR_STROKE_WIDTH },
        ]
      : buildCorridorRoughPaths(
          fb.wallA,
          fb.wallB,
          seedFrom(`corridor:${input.id}`),
          seedFrom(`corridor:${input.id}:2`),
          strokeRole
        );

    return {
      basePath: fb.path,
      markerEnd: input.markerEnd,
      fallbackFillPath: fb.path,
      fallbackTrailPath: input.isTraversed ? fb.path : null,
      paths,
      midX: fb.midX,
      midY: fb.midY,
    };
  }

  const rawShape = buildCorridorShape(input.geo);
  const shape = bridgeShapeIntoWalls(rawShape, input.geo);
  const mid = corridorShapeMidpoint(rawShape);
  const railStroke: InkRole = input.selected || input.isTraversed ? 'blood' : 'ink';

  const paths: InkPath[] = input.isDragging
    ? [
        { d: polygonToPath(shape.floor), stroke: 'none', fill: 'paper', strokeWidth: 0 },
        {
          d: polylineToPath(shape.left),
          stroke: railStroke,
          fill: 'none',
          strokeWidth: CORRIDOR_STROKE_WIDTH,
        },
        {
          d: polylineToPath(shape.right),
          stroke: railStroke,
          fill: 'none',
          strokeWidth: CORRIDOR_STROKE_WIDTH,
        },
      ]
    : [
        ...inkPolygon(shape.floor, {
          seed: seedFrom(`corridor:${input.id}:floor`),
          stroke: 'none',
          fill: 'paper',
          roughnessScale: FLOOR_ROUGHNESS_SCALE,
        }),
        ...inkCurve(shape.left, {
          seed: seedFrom(`corridor:${input.id}:l`),
          stroke: railStroke,
          strokeWidth: CORRIDOR_STROKE_WIDTH,
        }),
        ...inkCurve(shape.right, {
          seed: seedFrom(`corridor:${input.id}:r`),
          stroke: railStroke,
          strokeWidth: CORRIDOR_STROKE_WIDTH,
        }),
      ];

  return {
    basePath: shape.centre,
    fallbackFillPath: null,
    fallbackTrailPath: null,
    paths,
    midX: mid.x,
    midY: mid.y,
  };
}
