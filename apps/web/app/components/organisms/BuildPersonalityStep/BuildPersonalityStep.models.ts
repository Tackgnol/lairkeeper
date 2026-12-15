export interface BuildPersonalityStepProps {
  callingKey: string;
  impulse: string;
  revelry: string;
  vileFriend: string;
  impulses: readonly string[];
  revelries: readonly string[];
  onImpulseChange: (val: string) => void;
  onRevelryChange: (val: string) => void;
  onVileFriendChange: (val: string) => void;
}
