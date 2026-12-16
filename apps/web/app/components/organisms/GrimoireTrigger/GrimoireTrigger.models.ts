export interface GrimoireTriggerProps {
  /** `labelled` sits on parchment; `icon` is the square button for a charcoal masthead. */
  variant: 'labelled' | 'icon';
  isOpen?: boolean;
  pinned?: boolean;
  controlsId?: string;
  onPress?: () => void;
}
