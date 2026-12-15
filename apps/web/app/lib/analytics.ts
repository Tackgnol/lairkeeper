import Analytics from 'analytics';

/** Shared analytics instance (STD-007); providers plug in here when configured. */
export const analytics = Analytics({
  app: 'lairkeeper',
  plugins: [],
});

/** Track a domain event safely without breaking UI flows if analytics is unconfigured. */
export function trackEvent(name: string, payload?: Record<string, unknown>): void {
  try {
    void analytics.track(name, payload);
  } catch {
    // Non-fatal analytics error
  }
}
