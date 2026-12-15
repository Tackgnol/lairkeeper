export interface InvasionPartyMember {
  id: string;
  name: string;
  classKey: string;
  tier: number;
  slashes: number;
  traitsNote: string;
  gmNotes: string;
  figureFile: string;
}

export interface InvasionPartyListProps {
  invasionId: string;
  adventurers: readonly InvasionPartyMember[];
  frontAdventurerId: string | null;
  showGmControls: boolean;
  onAddSlash: (adventurerId: string) => void;
}
