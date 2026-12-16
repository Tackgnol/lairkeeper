import type { RuleSource } from '@wo/grimoire';
import type { ReactNode } from 'react';

export interface RuleQuoteProps {
  quote: string;
  source: RuleSource;
  seedKey?: string;
  children?: ReactNode;
}
