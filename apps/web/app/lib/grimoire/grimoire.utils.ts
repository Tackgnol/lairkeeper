import type { Role } from '@wo/contracts';
import {
  type GrimoireIndex,
  type LoadedGrimoireEntry,
  canRoleViewEntry,
  resolveEntry,
  search,
} from '@wo/grimoire';
import type { GrimoireContextValue, GrimoireMomentInput } from './grimoire.models';

function recordsEqual(
  a: Readonly<Record<string, unknown>> | undefined,
  b: Readonly<Record<string, unknown>> | undefined
): boolean {
  if (a === b) {
    return true;
  }
  if (!a || !b) {
    const obj = a ?? b;
    return !obj || Object.keys(obj).length === 0;
  }
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) {
    return false;
  }
  for (const key of keysA) {
    if (a[key] !== b[key]) {
      return false;
    }
  }
  return true;
}

/** Compare two reported moments field by field so re-renders do not reset Grimoire state. */
export function momentsEqual(
  a: GrimoireMomentInput | null,
  b: GrimoireMomentInput | null
): boolean {
  if (a === b) {
    return true;
  }
  if (!a || !b) {
    return false;
  }
  return (
    a.screen === b.screen &&
    a.step === b.step &&
    recordsEqual(a.state, b.state) &&
    recordsEqual(a.values, b.values)
  );
}

/** Return true if a keyboard event target is a text-entry control where "?" should type normally. */
export function isTextInputTarget(target: EventTarget | null): boolean {
  if (!target || typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') {
    return true;
  }
  return target.isContentEditable || target.closest('[contenteditable="true"]') !== null;
}

/** Resolve an entry's related keys to visible title items for the viewer's role. */
export function resolveRelatedItems(
  entry: LoadedGrimoireEntry | null,
  index: GrimoireIndex | null,
  role: Role
): Array<{ key: string; title: string }> {
  if (!entry || !index) {
    return [];
  }
  const items: Array<{ key: string; title: string }> = [];
  for (const key of entry.related) {
    const target = index.entries.get(key);
    if (target && canRoleViewEntry(target, role)) {
      items.push({ key: target.key, title: target.title });
    }
  }
  return items;
}

/** Resolve the currently visible Grimoire entry and search matches for the viewer's moment and role. */
export function deriveGrimoireView(
  index: GrimoireIndex | null,
  moment: GrimoireMomentInput | null,
  pinnedKey: string | null,
  query: string,
  role: Role
): { entry: LoadedGrimoireEntry | null; results: LoadedGrimoireEntry[] } {
  if (!index) {
    return { entry: null, results: [] };
  }
  const resolvedEntry = moment
    ? resolveEntry(index, {
        screen: moment.screen,
        step: moment.step,
        role,
        state: moment.state,
      })
    : null;
  const pinnedEntry = pinnedKey ? index.entries.get(pinnedKey) : undefined;
  const entry =
    pinnedEntry && canRoleViewEntry(pinnedEntry, role) ? pinnedEntry : resolvedEntry;
  const results = query.trim() ? search(index, query, role) : [];
  return { entry, results };
}

/** Build the Back / Back to now navigation prop when a Grimoire entry is pinned. */
export function buildGrimoireNavigation(
  grimoire: Pick<GrimoireContextValue, 'pinnedKey' | 'canGoBack' | 'back' | 'clearPinnedEntry'>
) {
  if (!grimoire.pinnedKey) {
    return undefined;
  }
  return {
    onBack: grimoire.canGoBack ? grimoire.back : undefined,
    onBackToNow: grimoire.clearPinnedEntry,
  };
}

/** Decide which body state a Grimoire container should show below the search bar. */
export function resolveGrimoireBodyState(
  grimoire: Pick<GrimoireContextValue, 'query' | 'loadError' | 'loading' | 'entry'>
): 'search' | 'error' | 'loading' | 'entry' {
  if (grimoire.query.trim().length > 0) {
    return 'search';
  }
  if (grimoire.loadError) {
    return 'error';
  }
  if (grimoire.loading || !grimoire.entry) {
    return 'loading';
  }
  return 'entry';
}
