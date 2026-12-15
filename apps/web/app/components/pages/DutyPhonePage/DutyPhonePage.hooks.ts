import { useEffect } from 'react';

const DUTY_VIBRATE_MS = 120;

/** Pulse haptic feedback once when a pending invasion duty prompt arrives on a mobile device. */
export function useDutyHapticCue(isPending: boolean) {
  useEffect(() => {
    if (!isPending || typeof navigator === 'undefined' || !('vibrate' in navigator)) {
      return;
    }
    try {
      navigator.vibrate(DUTY_VIBRATE_MS);
    } catch {
      // Browsers may reject vibrate() before user interaction.
    }
  }, [isPending]);
}
