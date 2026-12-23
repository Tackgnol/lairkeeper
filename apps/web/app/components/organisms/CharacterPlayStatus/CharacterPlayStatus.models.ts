export interface CharacterPlayStatusProps {
  name: string;
  canLeavePlay: boolean;
  canReturnToPlay: boolean;
  onLeavePlay: () => void;
  onReturnToPlay: () => void;
}
