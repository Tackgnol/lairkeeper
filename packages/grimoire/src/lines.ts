import { ROLE, type Role } from '@wo/contracts';
import type { GrimoireEntry, GrimoireValues } from './entry.models.js';

const PLACEHOLDER_PATTERN = /\{([a-zA-Z0-9_]+)\}/g;

function pickRawLines(entry: GrimoireEntry, role: Role): readonly string[] {
  if (role === ROLE.Gm) {
    return entry.now.gm ?? [];
  }
  if (role === ROLE.Table) {
    return entry.now.table ?? entry.now.player ?? [];
  }
  return entry.now.player ?? [];
}

/** Render role-appropriate "Now" lines with plain-text placeholder substitution, dropping lines with missing values. */
export function renderLines(
  entry: GrimoireEntry,
  role: Role,
  values: GrimoireValues = {}
): string[] {
  const rawLines = pickRawLines(entry, role);
  const rendered: string[] = [];

  for (const line of rawLines) {
    let missing = false;
    const substituted = line.replace(PLACEHOLDER_PATTERN, (_full, name: string) => {
      const val = values[name];
      if (val === undefined || val === null) {
        missing = true;
        return '';
      }
      const str = String(val);
      if (str.length === 0) {
        missing = true;
        return '';
      }
      return str;
    });
    if (!missing) {
      rendered.push(substituted);
    }
  }

  return rendered;
}
