import type { InternalNode } from '@xyflow/react';
import { useMemo } from 'react';
import type { CorridorGeometry } from '../../../lib/dungeon-geometry/dungeon-geometry.models';
import type { CorridorRenderPlan } from './DungeonCorridorEdge.models';
import { buildCorridorGeoKey, buildCorridorRenderPlan } from './DungeonCorridorEdge.utils';

/** Memoise a geometry-backed corridor render plan on the rounded geoKey so unaffected corridors skip Rough.js during drags. */
export function useCorridorPlanWithGeometry(
  id: string,
  geo: CorridorGeometry | null,
  isDragging: boolean,
  selected: boolean,
  isTraversed: boolean
): CorridorRenderPlan | null {
  const geoKey = geo ? buildCorridorGeoKey(geo) : null;

  return useMemo(() => {
    if (!geo) {
      return null;
    }
    return buildCorridorRenderPlan({
      id,
      geo,
      isDragging,
      selected,
      isTraversed,
      sourceNode: undefined,
      targetNode: undefined,
      sourceX: 0,
      sourceY: 0,
      targetX: 0,
      targetY: 0,
    });
    // geo is represented by geoKey (rounded); depending on the object would rebuild every frame
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, geoKey, isDragging, selected, isTraversed]);
}

/** Memoise the Part B fallback corridor render plan used only when mounted outside MapGeometryContext. */
export function useCorridorPlanFallback(input: {
  enabled: boolean;
  id: string;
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
}): CorridorRenderPlan | null {
  const {
    enabled,
    id,
    isDragging,
    selected,
    isTraversed,
    markerEnd,
    sourceNode,
    targetNode,
    sourceX,
    sourceY,
    targetX,
    targetY,
  } = input;

  return useMemo(() => {
    if (!enabled) {
      return null;
    }
    return buildCorridorRenderPlan({
      id,
      geo: null,
      isDragging,
      selected,
      isTraversed,
      markerEnd,
      sourceNode,
      targetNode,
      sourceX,
      sourceY,
      targetX,
      targetY,
    });
  }, [
    enabled,
    id,
    isDragging,
    selected,
    isTraversed,
    markerEnd,
    sourceNode,
    targetNode,
    sourceX,
    sourceY,
    targetX,
    targetY,
  ]);
}
