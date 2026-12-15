import type { CallingHeroProps } from '../../molecules/CallingHero/CallingHero.models';

export interface BuildCallingItem extends CallingHeroProps {
  key: string;
}

export interface BuildCallingStepProps {
  callings: readonly BuildCallingItem[];
  selectedKey: string;
  onSelect: (key: string) => void;
}
