export interface SetupMasterPlanStep {
  id: string;
  position: number;
  text: string;
  isFinalGoal: boolean;
}

export interface SetupMasterPlanProps {
  steps: readonly SetupMasterPlanStep[];
  canEdit: boolean;
}
