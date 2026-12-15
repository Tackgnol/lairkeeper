import type { RaceKey } from '../../../lib/races';

export interface BuildIdentityStepProps {
  name: string;
  raceKey: RaceKey;
  customRace: string;
  look: string;
  onNameChange: (val: string) => void;
  onRaceChange: (key: RaceKey) => void;
  onCustomRaceChange: (val: string) => void;
  onLookChange: (val: string) => void;
}
