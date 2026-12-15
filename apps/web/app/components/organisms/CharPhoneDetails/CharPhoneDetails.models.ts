export interface CharPhoneAbilityItem {
  id: string;
  name: string;
  effect: string;
  core: boolean;
}

export interface CharPhoneDetailsProps {
  abilities: readonly CharPhoneAbilityItem[];
  wickedXp: number;
  recklessXp: number;
}
