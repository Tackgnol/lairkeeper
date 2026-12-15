import { useState } from 'react';
import {
  defaultSelectedRoomId,
  enrichMapRooms,
  type DungeonFeatureDetail,
  type DungeonPackItem,
  type DungeonRoomDetail,
} from '../lib/dungeon';

/** Manage selected room state and derive map nodes, features, and stationed packs for that room. */
export function useDungeonRoomSelection(
  rooms: readonly DungeonRoomDetail[],
  features: readonly DungeonFeatureDetail[],
  packs: readonly DungeonPackItem[]
) {
  const [selectedRoomId, setSelectedRoomId] = useState<string>(() => defaultSelectedRoomId(rooms));
  const selectedRoom = rooms.find((r) => r.id === selectedRoomId) ?? rooms[0] ?? null;

  return {
    selectedRoom,
    setSelectedRoomId,
    mapRooms: enrichMapRooms(rooms, features),
    roomFeatures: selectedRoom ? features.filter((f) => f.roomId === selectedRoom.id) : [],
    roomPacks: selectedRoom ? packs.filter((p) => p.roomId === selectedRoom.id) : [],
  };
}
