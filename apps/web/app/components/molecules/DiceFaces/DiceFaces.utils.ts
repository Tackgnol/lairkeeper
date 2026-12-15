import type { RollResult } from '@wo/contracts';
import type { DieEntry } from './DiceFaces.models';

/** Map a RollResult into keyed die display entries with kept-die state. */
export function buildDieEntries(result: RollResult): DieEntry[] {
  return result.dice.map((value, position) => ({
    uid: `die-${result.dice.length}-${position}-${value}`,
    value,
    isKept: position === result.keptIndex,
  }));
}
