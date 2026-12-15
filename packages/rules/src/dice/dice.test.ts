import { Roller, type RandomEngine } from '@tackgnol/rpg-tools-roller';
import { ChaCha20Engine } from '@tackgnol/rpg-tools-roller/test-utils';
import { describe, expect, it } from 'vitest';
import { actionPool, createPoolRoller, poolExpression, rollPool, ticksFor } from '#dice';

/** RandomEngine that feeds exact 1..6 d6 faces into rpg-tools-roller's random-js bridge. */
function fixedD6Engine(faces: number[]): RandomEngine {
  let index = 0;
  return {
    id: 'fixed-d6',
    bytes: (n: number) => new Uint8Array(n),
    intInRange: () => {
      const face = faces[index % faces.length] ?? 1;
      index += 1;
      return face - 1;
    },
  };
}

describe('WO-020 dice and pools', () => {
  it('computes action pools with heart and shock modifiers', () => {
    expect(actionPool({ rating: 0, spendHeart: false, shocked: false })).toBe(0);
    expect(actionPool({ rating: 0, spendHeart: false, shocked: true })).toBe(0);
    expect(actionPool({ rating: 0, spendHeart: true, shocked: false })).toBe(1);
    expect(actionPool({ rating: 1, spendHeart: true, shocked: true })).toBe(1);
    expect(actionPool({ rating: 3, spendHeart: false, shocked: true })).toBe(2);
    expect(actionPool({ rating: 3, spendHeart: true, shocked: false })).toBe(4);
  });

  it('builds rpg-tools-roller expressions for 0d and Nd pools', () => {
    expect(poolExpression(-2)).toBe('2d6kl1');
    expect(poolExpression(0)).toBe('2d6kl1');
    expect(poolExpression(1)).toBe('1d6kh1');
    expect(poolExpression(4)).toBe('4d6kh1');
  });

  it('rolls 0d as 2d keep lowest via rpg-tools-roller', async () => {
    await expect(rollPool(0, fixedD6Engine([5, 2]))).resolves.toEqual({
      dice: [5, 2],
      kept: 2,
      keptIndex: 1,
      twoSixes: false,
    });
    await expect(rollPool(0, fixedD6Engine([1, 6]))).resolves.toEqual({
      dice: [1, 6],
      kept: 1,
      keptIndex: 0,
      twoSixes: false,
    });
    await expect(rollPool(0, fixedD6Engine([6, 6]))).resolves.toMatchObject({
      dice: [6, 6],
      kept: 6,
      twoSixes: false,
    });
  });

  it('rolls 1d..4d keeping highest and detecting two sixes via rpg-tools-roller', async () => {
    await expect(rollPool(1, fixedD6Engine([6]))).resolves.toEqual({
      dice: [6],
      kept: 6,
      keptIndex: 0,
      twoSixes: false,
    });

    const doubleSix = await rollPool(2, fixedD6Engine([6, 6]));
    expect(doubleSix.dice).toEqual([6, 6]);
    expect(doubleSix.kept).toBe(6);
    expect(doubleSix.dice[doubleSix.keptIndex]).toBe(6);
    expect(doubleSix.twoSixes).toBe(true);

    await expect(rollPool(3, fixedD6Engine([2, 5, 3]))).resolves.toEqual({
      dice: [2, 5, 3],
      kept: 5,
      keptIndex: 1,
      twoSixes: false,
    });

    const fourDiceCrit = await rollPool(4, fixedD6Engine([1, 6, 4, 6]));
    expect(fourDiceCrit.dice).toEqual([1, 6, 4, 6]);
    expect(fourDiceCrit.kept).toBe(6);
    expect(fourDiceCrit.dice[fourDiceCrit.keptIndex]).toBe(6);
    expect(fourDiceCrit.twoSixes).toBe(true);
  });

  it('supports default OSRandomEngine and deterministic seeded ChaCha20 Roller instances', async () => {
    const live = await rollPool(2);
    expect(live.dice).toHaveLength(2);
    expect(live.kept).toBe(Math.max(...live.dice));
    expect(live.dice[live.keptIndex]).toBe(live.kept);

    const defaultFn = createPoolRoller();
    const liveFromFactory = await defaultFn(1);
    expect(liveFromFactory.dice).toHaveLength(1);
    expect(liveFromFactory.kept).toBe(liveFromFactory.dice[0]);

    const seed = new Uint8Array(32).fill(42);
    const rollerA = createPoolRoller(new Roller({ engine: new ChaCha20Engine(seed) }));
    const rollerB = createPoolRoller(new Roller({ engine: new ChaCha20Engine(seed) }));
    expect(await rollerA(3)).toEqual(await rollerB(3));
  });

  it('computes ticksFor across all roll results and effect levels', () => {
    const fail = { dice: [2, 3], kept: 3, keptIndex: 1, twoSixes: false };
    const mixed = { dice: [2, 5], kept: 5, keptIndex: 1, twoSixes: false };
    const success = { dice: [1, 6], kept: 6, keptIndex: 1, twoSixes: false };
    const crit = { dice: [6, 6], kept: 6, keptIndex: 0, twoSixes: true };

    expect(ticksFor(fail)).toBe(0);
    expect(ticksFor(fail, 'strong')).toBe(0);
    expect(ticksFor(fail, 'weak')).toBe(0);
    expect(ticksFor(mixed, 'zero')).toBe(0);
    expect(ticksFor(mixed, 'weak')).toBe(0);
    expect(ticksFor(mixed, 'default')).toBe(1);
    expect(ticksFor(mixed, 'strong')).toBe(2);
    expect(ticksFor(success, 'weak')).toBe(1);
    expect(ticksFor(success, 'default')).toBe(2);
    expect(ticksFor(success, 'strong')).toBe(3);
    expect(ticksFor(crit, 'weak')).toBe(2);
    expect(ticksFor(crit, 'default')).toBe(3);
    expect(ticksFor(crit, 'strong')).toBe(4);
  });
});
