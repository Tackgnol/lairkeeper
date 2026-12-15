export interface DungeonRoomOption {
  id: string;
  name: string;
}

export interface DungeonAddRoomFormProps {
  rooms: readonly DungeonRoomOption[];
  defaultLinkRoomId: string;
  onClose: () => void;
}
