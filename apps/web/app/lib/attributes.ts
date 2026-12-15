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
