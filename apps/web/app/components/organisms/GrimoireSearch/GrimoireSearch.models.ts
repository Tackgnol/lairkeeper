import type { LoadedGrimoireEntry } from '@wo/grimoire';

export interface GrimoireSearchProps {
  query: string;
  results: readonly LoadedGrimoireEntry[];
  onQueryChange: (next: string) => void;
  onSelectEntry: (key: string) => void;
}
