import type { DungeonFeatureKind } from '@wo/contracts';

export interface DefensePickerProps {
  selectedKind: DungeonFeatureKind | null;
  onSelect: (kind: DungeonFeatureKind) => void;
}
