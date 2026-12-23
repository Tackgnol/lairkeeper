export interface BuildStepFooterProps {
  isFirstStep: boolean;
  isLastStep: boolean;
  nextLabel: string;
  isFinishing: boolean;
  onBack: () => void;
  onNext: () => void;
  onFinish: () => void;
}
