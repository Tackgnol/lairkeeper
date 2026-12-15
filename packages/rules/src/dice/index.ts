import { OSRandomEngine, Roller, type RandomEngine } from '@tackgnol/rpg-tools-roller';
import type { RollResult } from '@wo/contracts';
import type { ActionPoolInput, EffectLevel, RollPoolFn } from '#dice/dice.models';

export * from '#dice/dice.models';

let sharedDefaultRoller: Roller | undefined;

function getDefaultRoller(): Roller {
  sharedDefaultRoller ??= new Roller({ engine: new OSRandomEngine() });
  return sharedDefaultRoller;
}

/** Compute the d6 pool for an action roll, floored at 0. */
export function actionPool(input: ActionPoolInput): number {
  const raw = input.rating + (input.spendHeart ? 1 : 0) - (input.shocked ? 1 : 0);
  return Math.max(0, raw);
}

/** Build the rpg-tools-roller dice expression for a Wicked Ones d6 pool. */
export function poolExpression(pool: number): string {
  const safePool = Math.max(0, Math.floor(pool));
  return safePool === 0 ? '2d6kl1' : `${safePool}d6kh1`;
}

/** Create a pool roller backed by @tackgnol/rpg-tools-roller. */
export function createPoolRoller(roller?: Roller): RollPoolFn {
  const activeRoller = roller ?? getDefaultRoller();
  return async (pool: number): Promise<RollResult> => {
    const safePool = Math.max(0, Math.floor(pool));
    const rolled = await activeRoller.roll(poolExpression(safePool));
    const group = rolled.groups[0]!;
    const dice = group.dice.map((die) => Number(die.value));
    const keptIndex = group.dice.findIndex((die) => die.kept);
    const sixCount = dice.filter((value) => value === 6).length;

    return {
      dice,
      kept: rolled.total,
      keptIndex,
      twoSixes: safePool >= 2 && sixCount >= 2,
    };
  };
}

/** Roll a d6 pool (0d rolls 2d keep lowest; N>=1 rolls Nd keep highest) via rpg-tools-roller. */
export function rollPool(pool: number, engine?: RandomEngine): Promise<RollResult> {
  const roller = engine ? new Roller({ engine }) : getDefaultRoller();
  return createPoolRoller(roller)(pool);
}

/** Convert a RollResult and effect level into clock ticks or heart slashes (never outcome prose). */
export function ticksFor(result: RollResult, effect: EffectLevel = 'default'): number {
  if (effect === 'zero') {
    return 0;
  }

  let base: number;
  if (result.twoSixes) {
    base = 3;
  } else if (result.kept === 6) {
    base = 2;
  } else if (result.kept >= 4) {
    base = 1;
  } else {
    return 0;
  }

  if (effect === 'strong') {
    return base + 1;
  }
  if (effect === 'weak') {
    return Math.max(0, base - 1);
  }
  return base;
}
