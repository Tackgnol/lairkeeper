import type { RawGrimoireModules } from './entry.models.js';

/** Load all Polish Grimoire entries in a single Vite chunk. */
export const plModules: RawGrimoireModules = import.meta.glob('../content/pl/*.json', {
  eager: true,
});
