import { OSRandomEngine, Roller, type RandomEngine } from '@tackgnol/rpg-tools-roller';
import { createPoolRoller, type RollPoolFn } from '@wo/rules';

export type ServerRollFn = RollPoolFn;

/** Create a server-side dice roller backed by @tackgnol/rpg-tools-roller. */
export function createServerRoller(engine: RandomEngine = new OSRandomEngine()): ServerRollFn {
  return createPoolRoller(new Roller({ engine }));
}
