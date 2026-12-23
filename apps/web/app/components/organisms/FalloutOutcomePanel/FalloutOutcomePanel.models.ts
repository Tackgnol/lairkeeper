import type { FalloutKind, FalloutSeverity } from '~/lib/fallout';

export interface FalloutOutcomePanelProps {
  campaignId: string;
  kind: FalloutKind;
  severity: FalloutSeverity | null;
  pocketed: boolean;
  randomEntry: number | null;
  minorPocketed: number;
  majorPocketed: number;
  onSelectSeverity: (severity: FalloutSeverity) => void;
  onPocket: () => void;
  onRollRandomTable: () => void;
}
