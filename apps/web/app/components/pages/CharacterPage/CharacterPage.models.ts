import type { RollResult } from '@wo/contracts';
import type { CharacterSheetView } from '../../../lib/character-sheet';
import type { CampaignLayoutContextData } from '../../templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';

export interface CharacterPageProps {
  layout: CampaignLayoutContextData;
  canEdit: boolean;
  character: CharacterSheetView;
  abilities: readonly { id: string; name: string; effect: string; core: boolean }[];
  clocks: readonly { id: string; name: string; subtitle: string; filled: number; size: number }[];
  minionPacks: readonly { id: string; name: string; summary: string; tokenFile: string }[];
  partyCharacters: readonly { id: string; name: string; callingKey: string }[];
  lastRoll?: RollResult | null;
  /** Rendered at /me: the viewer's own sheet, highlighted as "My sheet" in the nav. */
  ownSheet?: boolean;
}
