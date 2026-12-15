import type { ReactNode } from 'react';

export interface RuledListProps {
  children: ReactNode;
  topRule?: boolean;
  className?: string;
}
