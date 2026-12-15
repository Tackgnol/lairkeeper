import { BaseEdge, EdgeLabelRenderer, useInternalNode, type EdgeProps } from '@xyflow/react';
import { useMemo } from 'react';
import { Button } from 'react-aria-components';
import { useCorridorGeometry } from '../../../lib/dungeon-geometry/map-geometry-context';
import type { DungeonCorridorFlowEdge } from './DungeonCorridorEdge.models';
import { buildCorridorRenderPlan } from './DungeonCorridorEdge.utils';
import './DungeonCorridorEdge.styles.css';

/** Hand-drawn flared curved corridor edge with paper floor fill; draws clean paths while an attached room is dragged. */
export function DungeonCorridorEdge({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  selected,
  markerEnd,
  data,
}: EdgeProps<DungeonCorridorFlowEdge>) {
  const sourceNode = useInternalNode(source);
  const targetNode = useInternalNode(target);
  const isDragging = Boolean(sourceNode?.dragging || targetNode?.dragging);
  const geo = useCorridorGeometry(id);
  const isSelected = Boolean(selected);
  const isTraversed = Boolean(data?.isTraversed);

  const plan = useMemo(
    () =>
      buildCorridorRenderPlan({
        id,
        geo,
        isDragging,
        selected: isSelected,
        isTraversed,
        markerEnd,
        sourceNode,
        targetNode,
        sourceX,
        sourceY,
        targetX,
        targetY,
      }),
    [
      id,
      geo,
      isDragging,
      isSelected,
      isTraversed,
      markerEnd,
      sourceNode,
      targetNode,
      sourceX,
      sourceY,
      targetX,
      targetY,
    ]
  );

  const canDelete = Boolean(isSelected && data?.editable && data.onDelete);

  return (
    <g data-ink={isDragging ? 'clean' : 'rough'}>
      <BaseEdge
        id={id}
        path={plan.basePath}
        interactionWidth={20}
        style={{ stroke: 'transparent' }}
        markerEnd={plan.markerEnd}
      />
      {plan.fallbackFillPath ? (
        <path
          d={plan.fallbackFillPath}
          strokeWidth={12}
          className="wo-dmap__corridor-fill"
          aria-hidden="true"
        />
      ) : null}
      {plan.paths.map((p, i) => (
        <path
          key={i}
          d={p.d}
          strokeWidth={p.strokeWidth}
          strokeDasharray={p.strokeDasharray}
          className={`wo-ink-stroke-${p.stroke} wo-ink-fill-${p.fill}`}
          aria-hidden="true"
        />
      ))}
      {plan.fallbackTrailPath ? (
        <path d={plan.fallbackTrailPath} className="wo-dmap__corridor-trail" aria-hidden="true" />
      ) : null}
      {canDelete ? (
        <EdgeLabelRenderer>
          <div
            className="wo-dmap__edge-actions nodrag nopan"
            style={{ transform: `translate(-50%, -50%) translate(${plan.midX}px, ${plan.midY}px)` }}
          >
            <Button
              type="button"
              className="wo-dmap__edge-delete"
              aria-label="Remove corridor"
              onPress={() => data?.onDelete?.(id)}
            >
              ×
            </Button>
          </div>
        </EdgeLabelRenderer>
      ) : null}
    </g>
  );
}
