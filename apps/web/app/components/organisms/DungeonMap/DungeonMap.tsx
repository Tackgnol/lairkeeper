import {
  ConnectionMode,
  ReactFlow,
  type Connection,
  type EdgeTypes,
  type NodeTypes,
  type OnNodesChange,
} from '@xyflow/react';
import { useMemo, useState } from 'react';
import { computeMapGeometry } from '../../../lib/dungeon-geometry/dungeon-geometry';
import { MapGeometryContext } from '../../../lib/dungeon-geometry/map-geometry-context';
import { DungeonCorridorEdge } from '../../molecules/DungeonCorridorEdge/DungeonCorridorEdge';
import type { DungeonCorridorFlowEdge } from '../../molecules/DungeonCorridorEdge/DungeonCorridorEdge.models';
import { DungeonMapControls } from '../../molecules/DungeonMapControls/DungeonMapControls';
import { DungeonRoomNode } from '../../molecules/DungeonRoomNode/DungeonRoomNode';
import type { DungeonRoomFlowNode } from '../../molecules/DungeonRoomNode/DungeonRoomNode.models';
import type { DungeonMapProps, RoomDragOverride } from './DungeonMap.models';
import {
  applyPositionChanges,
  buildFlowEdges,
  buildFlowNodes,
  buildGeometryLinks,
  buildGeometryRooms,
  indexRoomsById,
  resolveNonOverlappingPosition,
  resolveRoomConnection,
  resolveRoomMove,
  settleDragOverride,
  toggleSelectedEdge,
} from './DungeonMap.utils';
import './DungeonMap.styles.css';

const NODE_TYPES: NodeTypes = {
  room: DungeonRoomNode,
};

const EDGE_TYPES: EdgeTypes = {
  corridor: DungeonCorridorEdge,
};

const FIT_VIEW_OPTIONS = { padding: 0.14 } as const;

/** Interactive React Flow ink dungeon map with pan/zoom, room dragging, corridor wiring, and invasion trails. */
export function DungeonMap({
  rooms,
  links,
  selectedRoomId,
  onSelectRoom,
  visitedRoomIds = [],
  activeInvasionRoomId = null,
  packs = [],
  invaderTokens = [],
  editable = false,
  onMoveRoom,
  onConnectRooms,
  onDeleteLink,
}: DungeonMapProps) {
  const [dragOverrides, setDragOverrides] = useState<Readonly<Record<string, RoomDragOverride>>>(
    {}
  );
  const [draggingRoomIds, setDraggingRoomIds] = useState<ReadonlySet<string>>(() => new Set());
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  const roomById = indexRoomsById(rooms);
  const nodes = buildFlowNodes({
    rooms,
    dragOverrides,
    draggingRoomIds,
    selectedRoomId,
    activeInvasionRoomId,
    visitedRoomIds,
    packs,
    invaderTokens,
    editable,
  });
  const edges = buildFlowEdges({
    links,
    visitedRoomIds,
    selectedEdgeId,
    editable,
    onDeleteLink,
  });

  const geometryRooms = useMemo(
    () => buildGeometryRooms(rooms, dragOverrides),
    [rooms, dragOverrides]
  );
  const geometryLinks = useMemo(() => buildGeometryLinks(links), [links]);
  const geometry = useMemo(
    () => computeMapGeometry(geometryRooms, geometryLinks),
    [geometryRooms, geometryLinks]
  );

  const handleNodesChange: OnNodesChange<DungeonRoomFlowNode> = (changes) => {
    setDragOverrides((prev) => applyPositionChanges(prev, changes, roomById));
  };

  const handleNodeDragStart = (_event: unknown, node: DungeonRoomFlowNode) => {
    if (!editable) {
      return;
    }
    setDraggingRoomIds((prev) => {
      const next = new Set(prev);
      next.add(node.id);
      return next;
    });
  };

  const handleNodeDragStop = (_event: unknown, node: DungeonRoomFlowNode) => {
    setDraggingRoomIds((prev) => {
      if (!prev.has(node.id)) {
        return prev;
      }
      const next = new Set(prev);
      next.delete(node.id);
      return next;
    });
    if (!editable) {
      return;
    }
    const resolved = resolveNonOverlappingPosition(
      node.id,
      { x: Math.round(node.position.x), y: Math.round(node.position.y) },
      geometryRooms
    );
    setDragOverrides((prev) => settleDragOverride(prev, node.id, resolved, roomById));
    const move = resolveRoomMove(node.id, resolved, roomById);
    if (move) {
      onMoveRoom?.(move.roomId, move.x, move.y);
    }
  };

  const handleConnect = (connection: Connection) => {
    if (!editable) {
      return;
    }
    const link = resolveRoomConnection(connection);
    if (link) {
      onConnectRooms?.(link.fromRoomId, link.toRoomId);
    }
  };

  return (
    <div className="wo-dmap-frame">
      <MapGeometryContext.Provider value={geometry}>
        <ReactFlow<DungeonRoomFlowNode, DungeonCorridorFlowEdge>
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          edgeTypes={EDGE_TYPES}
          connectionMode={ConnectionMode.Loose}
          nodesDraggable={editable}
          nodesConnectable={editable}
          elementsSelectable
          elevateEdgesOnSelect={false}
          onNodesChange={handleNodesChange}
          onNodeDragStart={handleNodeDragStart}
          onNodeDragStop={handleNodeDragStop}
          onConnect={handleConnect}
          onNodeClick={(_event, node) => {
            setSelectedEdgeId(null);
            onSelectRoom?.(node.id);
          }}
          onEdgeClick={(_event, edge) => {
            if (editable) {
              setSelectedEdgeId((prev) => toggleSelectedEdge(prev, edge.id));
            }
          }}
          onPaneClick={() => setSelectedEdgeId(null)}
          fitView
          fitViewOptions={FIT_VIEW_OPTIONS}
          minZoom={0.45}
          maxZoom={1.75}
        >
          <DungeonMapControls fitViewPadding={FIT_VIEW_OPTIONS.padding} />
        </ReactFlow>
      </MapGeometryContext.Provider>
    </div>
  );
}
