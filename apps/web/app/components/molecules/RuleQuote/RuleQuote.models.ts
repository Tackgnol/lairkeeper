import type { RuleSource, RuleTable } from '@wo/grimoire';

export interface RuleQuoteProps {
  quote: string;
  list?: readonly string[];
  table?: RuleTable;
  source: RuleSource;
  seedKey?: string;
}
