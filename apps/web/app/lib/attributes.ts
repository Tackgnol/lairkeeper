import type { AttributeKey } from '@wo/rules';

export type { AttributeKey };

export interface AttributeGroup {
  readonly key: AttributeKey;
  readonly label: string;
  readonly actions: readonly string[];
}

/** Canonical Wicked Ones attribute-to-action groupings shared across character sheets. */
export const ATTRIBUTE_GROUPS: readonly AttributeGroup[] = [
  { key: 'brains', label: 'Brains', actions: ['scan', 'tinker', 'trick'] },
  { key: 'muscles', label: 'Muscles', actions: ['finesse', 'skulk', 'smash'] },
  { key: 'guts', label: 'Guts', actions: ['banter', 'invoke', 'threaten'] },
];

export const ALL_ACTION_KEYS: readonly string[] = ATTRIBUTE_GROUPS.flatMap(
  (group) => group.actions
);

export const MAX_STARTING_ACTION_RATING = 2;
