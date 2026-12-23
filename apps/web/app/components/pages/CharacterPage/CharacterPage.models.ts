import type { RollResult } from '@wo/contracts';
import type { CharacterSheetView } from '~/lib/character-sheet';
import type { CampaignLayoutContextData } from '~/lib/campaign-layout';

export interface CharacterPageProps {
  layout: CampaignLayoutContextData;
  canEdit: boolean;
  canReturnToPlay: boolean;
  character: CharacterSheetView;
  abilities: readonly { id: string; name: string; effect: string; core: boolean }[];
  clocks: readonly { id: string; name: string; subtitle: string; filled: number; size: number }[];
  minionPacks: readonly { id: string; name: string; summary: string; tokenFile: string }[];
  partyCharacters: readonly { id: string; name: string; callingKey: string; active: boolean }[];
  lastRoll?: RollResult | null;
  /** Rendered at /me: the viewer's own sheet, highlighted as "My sheet" in the nav. */
  ownSheet?: boolean;
}
