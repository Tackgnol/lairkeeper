import { ROLE, type Role } from '@wo/contracts';
import type { GrimoireIndex, LoadedGrimoireEntry } from './entry.models.js';
import { canRoleViewEntry } from './resolve.js';

const MAX_RESULTS = 20;

/** Fold case and diacritics (including Polish ł/Ł, which does not decompose under NFD) for accent-insensitive search. */
export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[łŁ]/g, 'l')
    .toLowerCase();
}

function matchesAllTokens(haystack: string, tokens: readonly string[]): boolean {
  return tokens.every((token) => haystack.includes(token));
}

function entryBodyText(entry: LoadedGrimoireEntry, role: Role): string {
  const parts: string[] = [entry.rule.quote];
  if (entry.rule.list) {
    parts.push(...entry.rule.list);
  }
  if (entry.rule.table) {
    parts.push(entry.rule.table.caption);
    for (const row of entry.rule.table.rows) {
      parts.push(row.label, row.text);
    }
  }
  if (role === ROLE.Gm && entry.gm) {
    parts.push(entry.gm);
  }
  return normalizeSearchText(parts.join(' '));
}

/** Search Grimoire entries by title, crumb/keywords, and rule body with accent-insensitive matching and role filtering. */
export function search(
  index: GrimoireIndex,
  query: string,
  role: Role
): LoadedGrimoireEntry[] {
  const normalized = normalizeSearchText(query).trim();
  if (!normalized) {
    return [];
  }
  const tokens = normalized.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) {
    return [];
  }

  const scored: Array<{ entry: LoadedGrimoireEntry; rank: number }> = [];

  for (const entry of index.list) {
    if (!canRoleViewEntry(entry, role)) {
      continue;
    }
    const title = normalizeSearchText(entry.title);
    const meta = normalizeSearchText([...entry.crumb, ...entry.keywords].join(' '));
    const body = entryBodyText(entry, role);

    let rank = 0;
    if (matchesAllTokens(title, tokens)) {
      rank = 3;
    } else if (matchesAllTokens(`${title} ${meta}`, tokens)) {
      rank = 2;
    } else if (matchesAllTokens(`${title} ${meta} ${body}`, tokens)) {
      rank = 1;
    }

    if (rank > 0) {
      scored.push({ entry, rank });
    }
  }

  scored.sort((a, b) => {
    if (b.rank !== a.rank) {
      return b.rank - a.rank;
    }
    if (b.entry.priority !== a.entry.priority) {
      return b.entry.priority - a.entry.priority;
    }
    return a.entry.key < b.entry.key ? -1 : a.entry.key > b.entry.key ? 1 : 0;
  });

  return scored.slice(0, MAX_RESULTS).map((item) => item.entry);
}
