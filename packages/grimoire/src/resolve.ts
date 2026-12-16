import { ROLE, type Role } from '@wo/contracts';
import type {
  CurrentMoment,
  GrimoireEntry,
  GrimoireIndex,
  LoadedGrimoireEntry,
  Moment,
} from './entry.models.js';

/** Return true if every moment an entry applies to is restricted to the GM role. */
export function isGmOnlyEntry(entry: GrimoireEntry): boolean {
  return entry.appliesTo.length > 0 && entry.appliesTo.every((m) => m.role === ROLE.Gm);
}

/** Return true if a moment is a bare screen overview (only screen set). */
export function isOverviewMoment(moment: Moment): boolean {
  const hasState = moment.state !== undefined && Object.keys(moment.state).length > 0;
  return moment.step === undefined && moment.role === undefined && !hasState;
}

function matchSpecificity(ruleMoment: Moment, current: CurrentMoment): number | null {
  if (ruleMoment.screen !== current.screen) {
    return null;
  }
  let score = 1;

  if (ruleMoment.step !== undefined) {
    if (ruleMoment.step !== current.step) {
      return null;
    }
    score += 1;
  }

  if (ruleMoment.role !== undefined) {
    if (ruleMoment.role !== current.role) {
      return null;
    }
    score += 1;
  }

  if (ruleMoment.state !== undefined) {
    const pairs = Object.entries(ruleMoment.state);
    for (const [k, expected] of pairs) {
      if (current.state?.[k] !== expected) {
        return null;
      }
      score += 1;
    }
  }

  return score;
}

/** Return true if the viewer's role is permitted to view an entry. */
export function canRoleViewEntry(entry: GrimoireEntry, role: Role): boolean {
  if (role === ROLE.Gm) {
    return true;
  }
  return !isGmOnlyEntry(entry);
}

/** Pick the entry for the viewer's current moment: the most specific matching entry, then priority, then key. */
export function resolveEntry(
  index: GrimoireIndex,
  moment: CurrentMoment
): LoadedGrimoireEntry | null {
  let best: LoadedGrimoireEntry | null = null;
  let bestSpecificity = -1;

  for (const entry of index.list) {
    if (!canRoleViewEntry(entry, moment.role)) {
      continue;
    }
    let entryBest = -1;
    for (const candidate of entry.appliesTo) {
      const score = matchSpecificity(candidate, moment);
      if (score !== null && score > entryBest) {
        entryBest = score;
      }
    }
    if (entryBest < 0) {
      continue;
    }
    if (
      best === null ||
      entryBest > bestSpecificity ||
      (entryBest === bestSpecificity && entry.priority > best.priority) ||
      (entryBest === bestSpecificity && entry.priority === best.priority && entry.key < best.key)
    ) {
      best = entry;
      bestSpecificity = entryBest;
    }
  }

  return best;
}
