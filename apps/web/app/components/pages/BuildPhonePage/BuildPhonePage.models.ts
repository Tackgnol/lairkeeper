import type { RaceKey } from '../../../lib/races';
import type { BuildCallingItem } from '../../organisms/BuildCallingStep/BuildCallingStep.models';
import type { CampaignLayoutContextData } from '../../templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';
import type { BUILD_STEP } from './BuildPhonePage.utils';

export type BuildStep = (typeof BUILD_STEP)[keyof typeof BUILD_STEP];

export interface BuildDraftState {
  stepIndex: number;
  callingKey: string;
  name: string;
  raceKey: RaceKey;
  customRace: string;
  look: string;
  ratings: Record<string, number>;
  impulse: string;
  revelry: string;
  vileFriend: string;
}

export type BuildDraftFields = Omit<BuildDraftState, 'stepIndex' | 'ratings'>;

export interface BuildDraftSeed {
  callingKey: string;
  impulse: string;
  revelry: string;
}

export type BuildDraftAction =
  | { type: 'next-step' }
  | { type: 'prev-step' }
  | { type: 'patch'; patch: Partial<BuildDraftFields> }
  | { type: 'set-rating'; actionKey: string; value: number };

export interface BuildPhonePageProps {
  layout: CampaignLayoutContextData;
  startingActionDots: number;
  callings: readonly BuildCallingItem[];
  impulses: readonly string[];
  revelries: readonly string[];
}
