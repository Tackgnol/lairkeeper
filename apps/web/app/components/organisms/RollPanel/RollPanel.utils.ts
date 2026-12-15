import { ROLL_MODE, rollModeSchema, type RollMode } from '@wo/contracts';

const STORAGE_KEY = 'wo_roll_mode';
const listeners = new Set<() => void>();

/** Validate an unknown value as a RollMode, falling back to ROLL_MODE.App. */
export function parseRollMode(raw: unknown): RollMode {
  const parsed = rollModeSchema.safeParse(raw);
  return parsed.success ? parsed.data : ROLL_MODE.App;
}

/** Read saved roll mode from localStorage with a safe fallback to ROLL_MODE.App. */
export function loadSavedRollMode(): RollMode {
  if (typeof window === 'undefined') {
    return ROLL_MODE.App;
  }
  try {
    return parseRollMode(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return ROLL_MODE.App;
  }
}

/** Persist the player's preferred roll mode to localStorage and notify subscribers. */
export function saveRollMode(mode: RollMode): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  }
  for (const listener of listeners) {
    listener();
  }
}

/** Subscribe to roll mode preference updates for hydration-safe useSyncExternalStore. */
export function subscribeRollMode(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
  };
}
