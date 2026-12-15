import type { DungeonFeatureKind } from '@wo/contracts';

export interface RoomDefenseRowProps {
  kind: DungeonFeatureKind;
  tier: number;
  description: string;
  tokenFile: string;
  ownerName?: string | null;
  ownerPortrait?: string | null;
}
