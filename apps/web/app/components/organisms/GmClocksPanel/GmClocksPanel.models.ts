export interface GmClockItem {
  id: string;
  name: string;
  filled: number;
  size: number;
}

export interface GmClocksPanelProps {
  clocks: readonly GmClockItem[];
  onTickClock: (clockId: string) => void;
}
