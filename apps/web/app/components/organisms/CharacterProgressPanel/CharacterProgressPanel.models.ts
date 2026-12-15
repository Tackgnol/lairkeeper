import type { CallingState } from '@wo/rules';

export interface CharacterClockItem {
  id: string;
  name: string;
  subtitle: string;
  filled: number;
  size: number;
}

export interface CharacterMinionPackItem {
  id: string;
  name: string;
  summary: string;
  tokenFile: string;
}

export type XpTrack = 'wicked' | 'reckless';

export interface CharacterProgressPanelProps {
  clocks: readonly CharacterClockItem[];
  wickedXp: number;
  recklessXp: number;
  minionPacks: readonly CharacterMinionPackItem[];
  callingState: CallingState;
  canEdit: boolean;
  onMarkXp: (track: XpTrack, value: number) => void;
}
