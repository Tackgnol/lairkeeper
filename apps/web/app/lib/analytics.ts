import Analytics from 'analytics';

type AnalyticsFactory = typeof Analytics;
type AnalyticsInstance = ReturnType<AnalyticsFactory>;

function resolveAnalyticsFactory(): AnalyticsFactory | null {
  if (typeof Analytics === 'function') {
    return Analytics;
  }
  const mod = Analytics as unknown as {
    default?: AnalyticsFactory;
    Analytics?: AnalyticsFactory;
  };
  return typeof mod.default === 'function'
    ? mod.default
    : typeof mod.Analytics === 'function'
      ? mod.Analytics
      : null;
}

let cachedInstance: AnalyticsInstance | null = null;

function getAnalytics(): AnalyticsInstance | null {
  if (typeof window === 'undefined') {
    return null;
  }
  if (!cachedInstance) {
    const factory = resolveAnalyticsFactory();
    if (!factory) {
      return null;
    }
    cachedInstance = factory({
      app: 'lairkeeper',
      plugins: [],
    });
  }
  return cachedInstance;
}

/** Track a domain event safely without breaking UI flows if analytics is unconfigured. */
export function trackEvent(name: string, payload?: Record<string, unknown>): void {
  try {
    const instance = getAnalytics();
    if (instance) {
      void instance.track(name, payload);
    }
  } catch {
    // Non-fatal analytics error
  }
}
