import type { CampaignLayoutContextData } from '../../templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';

export interface SetupRosterItem {
  memberId: string;
  displayName: string;
  role: 'gm' | 'player';
  character: {
    id: string;
    name: string;
    race: string;
    callingKey: string;
    portraitFile: string;
  } | null;
}

export interface SetupThemeOption {
  key: string;
  name: string;
  tagline: string;
  coreName: string;
  roomNames: string[];
  tokens: string[];
}

export interface SetupPlanStep {
  id: string;
  position: number;
  text: string;
  isFinalGoal: boolean;
  completed: boolean;
}

export interface SetupPageProps {
  layout: CampaignLayoutContextData;
  joinCode: string;
  playersVoteOnRaids: boolean;
  startingActionDots: number;
  themes: readonly SetupThemeOption[];
  masterPlan: readonly SetupPlanStep[];
  roster: readonly SetupRosterItem[];
}
