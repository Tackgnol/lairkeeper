import type { RollResult } from '@wo/contracts';
import type { InvasionDutyRow } from '../../organisms/InvasionDutiesTable/InvasionDutiesTable.models';
import type { InvasionLogEntry } from '../../organisms/InvasionLogPanel/InvasionLogPanel.models';
import type { InvasionPartyMember } from '../../organisms/InvasionPartyList/InvasionPartyList.models';
import type { CampaignLayoutContextData } from '../../templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';

export interface InvasionAdventurerView extends InvasionPartyMember {
  tokenFile: string;
}

export type InvasionFeatureView = InvasionDutyRow;

export interface ActiveInvasionView {
  id: string;
  name: string;
  subtitle: string;
  active: boolean;
  currentRoomId: string | null;
  visitedRoomIds: string[];
  engagementRoll: RollResult | null;
  log: InvasionLogEntry[];
}

export interface InvasionPageProps {
  layout: CampaignLayoutContextData;
  invasion: ActiveInvasionView;
  rooms: readonly {
    id: string;
    roomKey: string;
    name: string;
    x: number;
    y: number;
    width: number;
    height: number;
    tilt: number;
    tier: number;
    isBuilding: boolean;
    glyphFile: string;
  }[];
  links: readonly { id: string; fromRoomId: string; toRoomId: string }[];
  features: readonly InvasionFeatureView[];
  packs: readonly { id: string; name: string; roomId: string | null; tokenFile: string }[];
  adventurers: readonly InvasionAdventurerView[];
}
