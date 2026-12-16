import type { ReactNode } from 'react';

export interface StageFigure {
  file: string;
  alt: string;
}

export interface StageProps {
  figures: readonly StageFigure[];
  poolLabel: string;
  poolInfoMark?: ReactNode;
  mood: string;
  subtitle?: string;
  enlarged?: boolean;
  className?: string;
}
