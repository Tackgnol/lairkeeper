import type { RollResult } from '@wo/contracts';
import type { ReactNode } from 'react';

export interface CycleRosterCharacter {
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

export interface CycleDowntimeRosterProps {
  campaignId: string;
  characters: readonly CycleRosterCharacter[];
  impsTrait: string;
  impsDowntimeDetail: string;
  impsAction?: ReactNode;
  lastImpsRoll?: RollResult | null;
}
