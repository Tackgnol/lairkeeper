import type { DungeonFeatureKind } from '@wo/contracts';

export interface DungeonInspectorFeature {
  id: string;
  kind: DungeonFeatureKind;
  tier: number;
  description: string;
  dutyMemberId: string | null;
  tokenFile: string;
}

export interface DungeonInspectorOwner {
  memberId: string;
  displayName: string;
  portraitFile: string;
}

export interface DungeonInspectorProps {
  room: {
    id: string;
    name: string;
    kind: string;
    effect: string;
    glyphFile: string;
    atmosphericTraits: string[];
  };
  features: readonly DungeonInspectorFeature[];
  packs: readonly { id: string; name: string }[];
  dutyOwners: readonly DungeonInspectorOwner[];
  canEdit: boolean;
}
