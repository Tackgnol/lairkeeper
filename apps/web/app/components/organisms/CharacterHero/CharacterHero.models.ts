export interface PartyCharacterLink {
  id: string;
  name: string;
  callingKey: string;
}

export interface CharacterHeroProps {
  campaignId: string;
  characterId: string;
  name: string;
  race: string;
  callingKey: string;
  portraitFile: string;
  raceTokenFile: string;
  impulse: string;
  revelry: string;
  vileFriend: string;
  partyCharacters: readonly PartyCharacterLink[];
  /** The viewer's own character, linked to /me so "My sheet" stays current. */
  ownCharacterId?: string | null;
}
