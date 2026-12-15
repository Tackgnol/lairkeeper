import { Handle, Position, type NodeProps } from '@xyflow/react';
import { clsx } from 'clsx';
import { useMemo } from 'react';
import { ROOM_H, ROOM_W } from '../../../lib/dungeon-geometry/dungeon-geometry.constants';
import { useRoomDoorways } from '../../../lib/dungeon-geometry/map-geometry-context';
import { seedFrom } from '../../../lib/ink/ink';
import { Token } from '../../atoms/Token/Token';
import type { DungeonRoomFlowNode } from './DungeonRoomNode.models';
import { buildDoorwayMaskRects, buildRoomFrame, buildRoomMaskId } from './DungeonRoomNode.utils';
import './DungeonRoomNode.styles.css';

const MASK_PAD = 10;
const MASK_W = ROOM_W + MASK_PAD * 2;
const MASK_H = ROOM_H + MASK_PAD * 2;

/** Custom React Flow room card drawn with a Rough.js ink frame, doorway mask gaps, defense tokens, packs, and invaders. */
export function DungeonRoomNode({ id, data }: NodeProps<DungeonRoomFlowNode>) {
  const seed = seedFrom(`room:${id}`);
  const doorways = useRoomDoorways(id);
  const maskId = buildRoomMaskId(id);

  const framePaths = useMemo(
    () =>
      buildRoomFrame(seed, {
        isBuilding: data.isBuilding,
        isVisited: data.isVisited,
        isSelected: data.isSelected,
      }),
    [seed, data.isBuilding, data.isVisited, data.isSelected]
  );

  const fillPaths = framePaths.filter((p) => p.stroke === 'none');
  const wallPaths = framePaths.filter((p) => p.stroke !== 'none');
  const gapRects = buildDoorwayMaskRects(doorways);
  const handleClass = clsx('wo-dmap__handle', !data.editable && 'wo-dmap__handle--hidden');

  return (
    <div
      className={clsx('wo-dmap__room', {
        'wo-dmap__room--building': data.isBuilding,
        'wo-dmap__room--visited': data.isVisited,
        'wo-dmap__room--selected': data.isSelected,
      })}
      style={{ transform: `rotate(${data.tilt}deg)` }}
    >
      <svg
        viewBox={`0 0 ${ROOM_W} ${ROOM_H}`}
        width="100%"
        height="100%"
        className="wo-ink-layer"
        aria-hidden="true"
      >
        <defs>
          <mask
            id={maskId}
            maskUnits="userSpaceOnUse"
            x={-MASK_PAD}
            y={-MASK_PAD}
            width={MASK_W}
            height={MASK_H}
          >
            <rect x={-MASK_PAD} y={-MASK_PAD} width={MASK_W} height={MASK_H} fill="white" />
            {gapRects.map((rect) => (
              <rect
                key={rect.corridorId}
                x={rect.x}
                y={rect.y}
                width={rect.width}
                height={rect.height}
                fill="black"
              />
            ))}
          </mask>
        </defs>
        {fillPaths.map((p, i) => (
          <path
            key={i}
            d={p.d}
            strokeWidth={p.strokeWidth}
            className={`wo-ink-stroke-${p.stroke} wo-ink-fill-${p.fill}`}
          />
        ))}
        <g mask={`url(#${maskId})`}>
          {wallPaths.map((p, i) => (
            <path
              key={i}
              d={p.d}
              strokeWidth={p.strokeWidth}
              strokeDasharray={p.strokeDasharray}
              className={`wo-ink-stroke-${p.stroke} wo-ink-fill-${p.fill}`}
            />
          ))}
        </g>
      </svg>

      <Handle
        id="left"
        type="source"
        position={Position.Left}
        className={handleClass}
        isConnectable={data.editable}
      />
      <Handle
        id="right"
        type="source"
        position={Position.Right}
        className={handleClass}
        isConnectable={data.editable}
      />
      <Handle
        id="top"
        type="source"
        position={Position.Top}
        className={handleClass}
        isConnectable={data.editable}
      />
      <Handle
        id="bottom"
        type="source"
        position={Position.Bottom}
        className={handleClass}
        isConnectable={data.editable}
      />

      <Token file={data.glyphFile} alt="" size="md" />
      <span className="wo-dmap__room-name">{data.name}</span>

      {data.featureTokens.length > 0 ? (
        <span className="wo-dmap__tokens" aria-hidden="true">
          {data.featureTokens.map((file, idx) => (
            <span key={`${file}-${idx}`} className="wo-dmap__token-badge">
              <Token file={file} alt="" size="xs" />
            </span>
          ))}
        </span>
      ) : null}

      {data.invaders.length > 0 ? (
        <span className="wo-dmap__invaders">
          {data.invaders.map((inv) => (
            <Token key={inv.id} file={inv.tokenFile} alt={inv.name} size="md" />
          ))}
        </span>
      ) : null}

      {data.packs.map((pack) => (
        <span key={pack.id} className={clsx('wo-dmap__pack', pack.aware && 'wo-dmap__pack--aware')}>
          <Token file={pack.tokenFile} alt="" size="xs" />
          <span>{pack.aware ? 'Aware' : 'Unaware'}</span>
        </span>
      ))}
    </div>
  );
}
