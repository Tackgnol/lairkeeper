import type { ReactNode } from 'react';

export interface RaidVotePlanOption {
  key: string;
  name: string;
  desc: string;
  voterPortraits: readonly string[];
}

export interface RaidVotePlanGridProps {
  plans: readonly RaidVotePlanOption[];
  selectedPlanKey: string | undefined;
  locked: boolean;
  onSelectPlan: (planKey: string) => void;
  selectedPlanInfoMark?: ReactNode;
}
