import type { FalloutKind } from '@wo/contracts';

export interface GmPocketSlotItem {
  id: string;
  kind: FalloutKind;
  severity: 'minor' | 'major';
  slotIndex: number;
  held: boolean;
  note: string;
}

export interface GmPocketedPanelProps {
  pocketed: readonly GmPocketSlotItem[];
  onToggleSlot: (slotId: string, nextHeld: boolean) => void;
}
