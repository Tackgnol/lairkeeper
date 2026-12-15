import type { FactionAlignment } from '@wo/contracts';

export interface MapFactionPin {
  id: string;
  name: string;
  shortName: string;
  alignment: FactionAlignment;
  tier: number;
  mapX: number;
  mapY: number;
  voterPortraits?: string[];
}

export interface QuietValleyMapProps {
  lairName: string;
  factions: readonly MapFactionPin[];
  selectedFactionId?: string | null;
  onSelectFaction?: (factionId: string) => void;
  compact?: boolean;
}
