import type { ReactNode } from 'react';

export interface RaidPlanRowProps {
  planKey: string;
  name: string;
  description: string;
  selected: boolean;
  isDisabled: boolean;
  voterPortraits: readonly string[];
  onSelect: () => void;
  infoMark?: ReactNode;
}
