import type { Role } from '@wo/contracts';
import {
  type GrimoireIndex,
  type LoadedGrimoireEntry,
  canRoleViewEntry,
} from '@wo/grimoire';
import type { GrimoireMomentInput } from './grimoire.models';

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
