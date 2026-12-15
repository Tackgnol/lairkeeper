import type { RollResult } from '@wo/contracts';
import type { CampaignLayoutContextData } from '../../templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';

export interface PhaseShortcut {
  href: string;
  label: string;
}

export interface CycleCharacterRow {
  id: string;
  name: string;
  race: string;
  callingKey: string;
  portraitFile: string;
  raceTokenFile: string;
  downtimeActivity: string | null;
  downtimeDetail: string;
  downtimeDone: boolean;
}

export interface CycleClockItem {
  id: string;
  name: string;
  subtitle: string;
  size: number;
  filled: number;
  gmOnly: boolean;
  iconFile: string | null;
}

export interface CyclePageProps {
  layout: CampaignLayoutContextData;
  hoardGold: number;
  impsTrait: string;
  impsDowntimeDetail: string;
  lastRecoverySummary: readonly string[];
  characters: readonly CycleCharacterRow[];
  clocks: readonly CycleClockItem[];
  masterPlanCompleted: number;
  masterPlanTotal: number;
  pocketedCounts: {
    minorBlowback: number;
    majorBlowback: number;
    minorCalamity: number;
    majorCalamity: number;
  };
  lastImpsRoll?: RollResult | null;
}
