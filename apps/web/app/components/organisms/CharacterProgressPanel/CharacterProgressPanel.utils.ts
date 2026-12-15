import type { CallingState } from '@wo/rules';

/** Summarize calling-specific state fields into a readable single-line readout. */
export function formatCallingNotes(callingState: CallingState, fallbackLabel: string): string {
  const summary = Object.entries(callingState)
    .filter(([key]) => key !== 'calling')
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') || '—' : String(value)}`)
    .join(' · ');
  return summary || fallbackLabel;
}
