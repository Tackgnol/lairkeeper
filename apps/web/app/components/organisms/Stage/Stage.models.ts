export interface StageFigure {
  file: string;
  alt: string;
}

export interface StageProps {
  figures: readonly StageFigure[];
  poolLabel: string;
  mood: string;
  subtitle?: string;
  enlarged?: boolean;
  className?: string;
}
