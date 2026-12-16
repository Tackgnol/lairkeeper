import type {
  GrimoireEntry,
  GrimoireIndex,
  GrimoireLocale,
  LoadedGrimoireEntry,
  RawGrimoireModules,
} from './entry.models.js';
import { grimoireEntrySchema } from './entry.schemas.js';

const PLACEHOLDER_PATTERN = /\{([a-zA-Z0-9_]+)\}/g;

function extractFileKey(filePath: string): string {
  const normalized = filePath.replaceAll('\\', '/');
  const fileName = normalized.slice(normalized.lastIndexOf('/') + 1);
  return fileName.endsWith('.json') ? fileName.slice(0, -5) : fileName;
}

function unwrapModule(mod: { default: unknown } | unknown): unknown {
  if (mod && typeof mod === 'object' && 'default' in mod) {
    return (mod as { default: unknown }).default;
  }
  return mod;
}

/** Extract every unique {placeholder} token referenced across an entry's now lines. */
export function extractPlaceholders(entry: GrimoireEntry): string[] {
  const found = new Set<string>();
  const buckets = [entry.now.gm, entry.now.player, entry.now.table];
  for (const lines of buckets) {
    if (!lines) {
      continue;
    }
    for (const line of lines) {
      for (const match of line.matchAll(PLACEHOLDER_PATTERN)) {
        const name = match[1];
        if (name) {
          found.add(name);
        }
      }
    }
  }
  return [...found].sort();
}

function parseModules(rawModules: RawGrimoireModules): Map<string, GrimoireEntry> {
  const parsed = new Map<string, GrimoireEntry>();
  for (const [filePath, raw] of Object.entries(rawModules)) {
    const fileKey = extractFileKey(filePath);
    const result = grimoireEntrySchema.safeParse(unwrapModule(raw));
    if (!result.success) {
      throw new Error(
        `Invalid Grimoire entry in "${filePath}": ${result.error.issues
          .map((issue) => `${issue.path.join('.') || '<root>'}: ${issue.message}`)
          .join('; ')}`
      );
    }
    const entry = result.data;
    if (entry.key !== fileKey) {
      throw new Error(
        `Grimoire entry key mismatch in "${filePath}": expected key "${fileKey}", got "${entry.key}"`
      );
    }
    if (parsed.has(entry.key)) {
      throw new Error(`Duplicate Grimoire entry key "${entry.key}" in "${filePath}"`);
    }
    parsed.set(entry.key, entry);
  }
  return parsed;
}

/** Build a validated GrimoireIndex from raw English and optional localized module maps. */
export function buildGrimoireIndex(
  rawEn: RawGrimoireModules,
  locale: GrimoireLocale = 'en',
  rawLocale?: RawGrimoireModules
): GrimoireIndex {
  const enMap = parseModules(rawEn);
  const entries = new Map<string, LoadedGrimoireEntry>();

  if (locale === 'en' || !rawLocale) {
    for (const [key, entry] of enMap) {
      entries.set(key, entry);
    }
  } else {
    const localizedMap = parseModules(rawLocale);
    for (const [key, enEntry] of enMap) {
      const localized = localizedMap.get(key);
      if (localized) {
        entries.set(key, localized);
      } else {
        entries.set(key, { ...enEntry, untranslated: true });
      }
    }
    for (const [key, localized] of localizedMap) {
      if (!entries.has(key)) {
        entries.set(key, localized);
      }
    }
  }

  const list = [...entries.values()].sort((a, b) =>
    a.key < b.key ? -1 : a.key > b.key ? 1 : 0
  );

  return { locale, entries, list };
}

export type LocaleFetcher = (locale: GrimoireLocale) => Promise<RawGrimoireModules>;

async function defaultFetchLocale(locale: GrimoireLocale): Promise<RawGrimoireModules> {
  if (locale === 'pl') {
    const { plModules } = await import('./locale-pl.js');
    return plModules;
  }
  const { enModules } = await import('./locale-en.js');
  return enModules;
}

/** Create a cached Grimoire loader that evicts rejected promises so failed loads can be retried. */
export function createGrimoireLoader(fetchLocale: LocaleFetcher = defaultFetchLocale) {
  const localCache = new Map<GrimoireLocale, Promise<GrimoireIndex>>();

  const load = (locale: GrimoireLocale = 'en'): Promise<GrimoireIndex> => {
    const normalized: GrimoireLocale = locale === 'pl' ? 'pl' : 'en';
    const cached = localCache.get(normalized);
    if (cached) {
      return cached;
    }

    const promise = (async () => {
      const enRaw = await fetchLocale('en');
      if (normalized === 'pl') {
        const plRaw = await fetchLocale('pl');
        return buildGrimoireIndex(enRaw, 'pl', plRaw);
      }
      return buildGrimoireIndex(enRaw, 'en');
    })().catch((err: unknown) => {
      localCache.delete(normalized);
      throw err;
    });

    localCache.set(normalized, promise);
    return promise;
  };

  return {
    load,
    clear: () => localCache.clear(),
  };
}

const defaultLoader = createGrimoireLoader();

/** Lazily load and validate the Grimoire index for a locale, caching successful loads per locale. */
export function loadGrimoire(locale: GrimoireLocale = 'en'): Promise<GrimoireIndex> {
  return defaultLoader.load(locale);
}

/** Clear cached locale promises (primarily for tests). */
export function clearGrimoireCache(): void {
  defaultLoader.clear();
}
