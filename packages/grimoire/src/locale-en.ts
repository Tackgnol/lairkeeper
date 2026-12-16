import type { RawGrimoireModules } from './entry.models.js';

/** Load all English Grimoire entries in a single Vite chunk. */
export const enModules: RawGrimoireModules = import.meta.glob('../content/en/*.json', {
  eager: true,
});
