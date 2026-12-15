export interface BuildStepFooterProps {
  isFirstStep: boolean;
  isLastStep: boolean;
  nextLabel: string;
  onBack: () => void;
  onNext: () => void;
  onFinish: () => void;
}
