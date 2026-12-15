import type { SelectedAction } from '../../../lib/character-sheet';

export interface CharacterActionsListProps {
  actionRatings: Record<string, number>;
  selectedActionKey: string;
  onSelectAction: (selection: SelectedAction) => void;
}
