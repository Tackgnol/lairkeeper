export interface InvasionLogEntry {
  id: string;
  text: string;
  dice?: number[];
  kept?: number;
}

export interface InvasionLogPanelProps {
  entries: readonly InvasionLogEntry[];
}
