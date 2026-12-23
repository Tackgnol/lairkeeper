import type { CallingState } from '@wo/rules';
import type { AttributeKey } from './attributes';

export interface CharacterSheetView {
  id: string;
  memberId: string;
  /** False once the character died or retired; its sheet is then read-only. */
  active: boolean;
  name: string;
  race: string;
  callingKey: string;
  impulse: string;
  revelry: string;
  vileFriend: string;
  stress: number;
  feral: boolean;
  hearts: number;
  maxHearts: number;
  gold: number;
  goldCap: number;
  wickedXp: number;
  recklessXp: number;
  shockedAttribute: AttributeKey | null;
  bloodied: boolean;
  actionRatings: Record<string, number>;
  callingState: CallingState;
  gear: Array<{ name: string; tokenFile?: string }>;
  supply: Array<{ label: string; used: boolean }>;
  portraitFile: string;
  raceTokenFile: string;
}

export interface PartyCharacterLink {
  id: string;
  name: string;
  callingKey: string;
  active: boolean;
}

/** The intent that takes a character out of play or returns it. */
export type PlayIntent = 'leave-play' | 'return-to-play';

export interface SelectedAction {
  actionKey: string;
  attributeKey: AttributeKey;
}

/** Format the dice-pool formula summary shown beneath the RollPanel title. */
export function formatActionFormula(
  actionKey: string,
  rating: number,
  usingHeart: boolean,
  isShocked: boolean
): string {
  return `${actionKey} ${rating}${usingHeart ? ' + dark heart 1' : ''}${isShocked ? ' − shock 1' : ''}`;
}
