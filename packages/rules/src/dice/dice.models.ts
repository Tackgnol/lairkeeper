import type { RollResult } from '@wo/contracts';

export type EffectLevel = 'zero' | 'weak' | 'default' | 'strong';

export type RollPoolFn = (pool: number) => Promise<RollResult>;

export interface ActionPoolInput {
  rating: number;
  spendHeart: boolean;
  shocked: boolean;
}
