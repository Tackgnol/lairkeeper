import type { PlayIntent } from '~/lib/character-sheet';

export interface CharacterPlayStatusProps {
  name: string;
  intent: PlayIntent;
  onSubmit: () => void;
}
