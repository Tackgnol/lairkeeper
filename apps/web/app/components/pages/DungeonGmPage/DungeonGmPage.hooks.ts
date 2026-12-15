import { useState } from 'react';
import { useIntentSubmit } from '../../../lib/use-intent-submit';

/** Manage GM-only room drawer state and dungeon mutation intents (tier, drag, corridor links). */
export function useDungeonGmActions() {
  const { submitIntent } = useIntentSubmit();
  const [drawingRoom, setDrawingRoom] = useState(false);

  return {
    drawingRoom,
    toggleDrawingRoom: () => setDrawingRoom((open) => !open),
    closeDrawingRoom: () => setDrawingRoom(false),
    setTier: (nextTier: number) => submitIntent({ intent: 'set-tier', tier: String(nextTier) }),
    moveRoom: (roomId: string, x: number, y: number) =>
      submitIntent({ intent: 'move-room', roomId, x: String(x), y: String(y) }),
    connectRooms: (fromRoomId: string, toRoomId: string) =>
      submitIntent({ intent: 'add-link', fromRoomId, toRoomId }),
    deleteLink: (linkId: string) => submitIntent({ intent: 'remove-link', linkId }),
  };
}
