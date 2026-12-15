export interface BuildActionsStepProps {
  ratings: Record<string, number>;
  startingActionDots: number;
  onRatingChange: (key: string, val: number) => void;
}
