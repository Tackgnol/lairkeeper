import type { RollResult } from '@wo/contracts';
import type { CharacterSheetView } from '../../../lib/character-sheet';
import type { CampaignLayoutContextData } from '../../templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';

export interface ActiveDrawerRoll {
  actionKey: string;
  pool: number;
  formulaNote: string;
}

export interface CharPhonePageProps {
  layout: CampaignLayoutContextData;
  character: CharacterSheetView;
  abilities: readonly { id: string; name: string; effect: string; core: boolean }[];
  lastRoll?: RollResult | null;
}
