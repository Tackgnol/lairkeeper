import type { SelectedAction } from '../../../lib/character-sheet';

export interface CharPhoneActionsProps {
  actionRatings: Record<string, number>;
  onSelectAction: (selection: SelectedAction) => void;
}
