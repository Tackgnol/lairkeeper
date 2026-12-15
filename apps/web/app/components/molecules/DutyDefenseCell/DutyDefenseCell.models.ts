import type { DungeonFeatureKind } from '@wo/contracts';

export interface DutyDefenseCellProps {
  tokenFile: string;
  kind: DungeonFeatureKind;
  description: string;
  usedBefore: boolean;
}
