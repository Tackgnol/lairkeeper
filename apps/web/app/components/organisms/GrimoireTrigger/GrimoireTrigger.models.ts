export interface GrimoireTriggerProps {
  variant: 'desktop' | 'phone';
  isOpen?: boolean;
  pinned?: boolean;
  controlsId?: string;
  onPress?: () => void;
}
