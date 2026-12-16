import type { ReactNode } from 'react';

export interface CharacterConditionProps {
  stress: number;
  feral: boolean;
  shockedAttribute: 'brains' | 'muscles' | 'guts' | null;
  bloodied: boolean;
  hearts: number;
  maxHearts: number;
  gold: number;
  goldCap: number;
  canEdit: boolean;
  onIntent: (fields: Record<string, string>) => void;
  shockInfoMark?: ReactNode;
  bloodiedInfoMark?: ReactNode;
}
