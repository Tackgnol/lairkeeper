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
}
