import { createContext, useContext } from 'react';
import type { CorridorGeometry, Doorway, MapGeometry } from './dungeon-geometry.models';

const EMPTY_DOORWAYS: Doorway[] = [];

export const MapGeometryContext = createContext<MapGeometry | null>(null);

/** Read the room-local doorways for a dungeon room; returns an empty array outside a provider. */
export function useRoomDoorways(roomId: string): Doorway[] {
  const geometry = useContext(MapGeometryContext);
  if (!geometry) {
    return EMPTY_DOORWAYS;
  }
  return geometry.doorwaysByRoom[roomId] ?? EMPTY_DOORWAYS;
}

/** Read the map-space geometry for a dungeon corridor; returns null outside a provider. */
export function useCorridorGeometry(corridorId: string): CorridorGeometry | null {
  const geometry = useContext(MapGeometryContext);
  if (!geometry) {
    return null;
  }
  return geometry.corridors[corridorId] ?? null;
}
