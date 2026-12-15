import type { Edge } from '@xyflow/react';
import type { InkPath } from '../../../lib/ink/ink.models';

export interface DungeonCorridorEdgeData extends Record<string, unknown> {
  isTraversed: boolean;
  editable: boolean;
  onDelete?: (linkId: string) => void;
}

export type DungeonCorridorFlowEdge = Edge<DungeonCorridorEdgeData, 'corridor'>;

export interface FallbackCorridorGeometry {
  path: string;
  wallA: string;
  wallB: string;
  midX: number;
  midY: number;
}

export interface NodeBox {
  cx: number;
  cy: number;
  halfW: number;
  halfH: number;
  isBuilding: boolean;
}

export interface CorridorRenderPlan {
  basePath: string;
  markerEnd?: string;
  fallbackFillPath: string | null;
  fallbackTrailPath: string | null;
  paths: InkPath[];
  midX: number;
  midY: number;
}
