import type { CampaignLayoutContextData } from '../../templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';

export interface GmCharacterCompel {
  id: string;
  name: string;
  race: string;
  callingKey: string;
  stress: number;
  impulse: string;
  revelry: string;
  portraitFile: string;
  impulseMarked: boolean;
  revelryMarked: boolean;
}

export interface GmPocketSlot {
  id: string;
  kind: 'calamity' | 'blowback';
  severity: 'minor' | 'major';
  slotIndex: number;
  held: boolean;
  note: string;
}

export interface GmScreenPageProps {
  layout: CampaignLayoutContextData;
  sessionNumber: number;
  characters: readonly GmCharacterCompel[];
  reminders: readonly { key: string; marked: boolean }[];
  pocketed: readonly GmPocketSlot[];
  gmClocks: readonly { id: string; name: string; filled: number; size: number }[];
  majorInvasions: readonly {
    id: string;
    position: number;
    title: string;
    status: 'planned' | 'underway' | 'repelled';
    tokenFile: string | null;
  }[];
  sessionNote: string;
  tableUrl: string;
  tableQrDataUrl: string;
}
