import type { DungeonThemeRoomRef } from '../../../lib/dungeon';

export interface DungeonThemeRoomsProps {
  themeKey: string;
  themeRooms: readonly DungeonThemeRoomRef[];
}
