import type { Role } from '@wo/contracts';
import type { CycleStepKey } from '@wo/rules';
import type { z } from 'zod';
import type {
  grimoireEntrySchema,
  grimoireLocaleSchema,
  momentSchema,
  ruleSourceDocSchema,
  ruleSourceSchema,
  ruleTableRowSchema,
  ruleTableSchema,
  screenIdSchema,
} from './entry.schemas.js';

export type ScreenId = z.infer<typeof screenIdSchema>;
export type GrimoireLocale = z.infer<typeof grimoireLocaleSchema>;
export type Moment = z.infer<typeof momentSchema>;
export type RuleTableRow = z.infer<typeof ruleTableRowSchema>;
export type RuleTable = z.infer<typeof ruleTableSchema>;
export type RuleSourceDoc = z.infer<typeof ruleSourceDocSchema>;
export type RuleSource = z.infer<typeof ruleSourceSchema>;
export type GrimoireEntry = z.infer<typeof grimoireEntrySchema>;

export type LoadedGrimoireEntry = GrimoireEntry & {
  untranslated?: boolean;
};

export interface GrimoireIndex {
  locale: GrimoireLocale;
  entries: ReadonlyMap<string, LoadedGrimoireEntry>;
  list: readonly LoadedGrimoireEntry[];
}

export interface CurrentMoment {
  screen: ScreenId;
  step?: CycleStepKey;
  role: Role;
  state?: Readonly<Record<string, string>>;
}

export type GrimoireValue = string | number | boolean | null | undefined;
export type GrimoireValues = Readonly<Record<string, GrimoireValue>>;

export type RawGrimoireModules = Readonly<Record<string, { default: unknown } | unknown>>;
