import type { FactionAlignment } from '@wo/contracts';
import type { CampaignLayoutContextData } from '../../templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';

export interface FactionRowView {
  id: string;
  key: string;
  name: string;
  shortName: string;
  alignment: FactionAlignment;
  stance: string;
  tier: number;
  mapX: number;
  mapY: number;
  gmNote: string;
  lastRollDice: number[] | null;
  lastRollKeptIndex: number | null;
  lastRollTicks: number | null;
  clock: { id: string; name: string; filled: number; size: number } | null;
}

export interface FactionsPageProps {
  layout: CampaignLayoutContextData;
  factions: readonly FactionRowView[];
}
