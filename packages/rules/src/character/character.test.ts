import { describe, expect, it } from 'vitest';
import {
  addGold,
  adjustHearts,
  applyBloodied,
  applyGrants,
  applyShock,
  consumeShock,
  markXp,
  setStress,
} from '#character';

describe('WO-021 character rules', () => {
  it('tracks stress 0..6 and feral state', () => {
    expect(setStress(4, 2)).toEqual({ stress: 6, feral: true });
    expect(setStress(6, 2)).toEqual({ stress: 6, feral: true });
    expect(setStress(6, -1)).toEqual({ stress: 5, feral: false });
    expect(setStress(1, -5)).toEqual({ stress: 0, feral: false });
  });

  it('caps gold and overflows excess to the hoard', () => {
    expect(addGold(2, 1, 3)).toEqual({ gold: 3, hoardOverflow: 0 });
    expect(addGold(2, 3, 3)).toEqual({ gold: 3, hoardOverflow: 2 });
    expect(addGold(3, 2, 4)).toEqual({ gold: 4, hoardOverflow: 1 });
    expect(addGold(1, -3, 3)).toEqual({ gold: 0, hoardOverflow: 0 });
  });

  it('clamps dark hearts', () => {
    expect(adjustHearts(2, -1, 2)).toBe(1);
    expect(adjustHearts(2, 2, 3)).toBe(3);
    expect(adjustHearts(0, -1, 2)).toBe(0);
  });

  it('handles shock and bloodied harm including second bloodied death', () => {
    const clean = {
      shocked: { brains: false, muscles: false, guts: false },
      bloodied: false,
      dead: false,
    };
    const shocked = applyShock(clean, 'brains');
    expect(shocked.shocked.brains).toBe(true);
    expect(consumeShock(shocked, 'brains').shocked.brains).toBe(false);

    const bloodiedOnce = applyBloodied(clean);
    expect(bloodiedOnce).toEqual({
      shocked: { brains: true, muscles: true, guts: true },
      bloodied: true,
      dead: false,
    });
    expect(applyBloodied(bloodiedOnce).dead).toBe(true);
  });

  it('marks wicked, reckless, and guardian XP and fires triggers once', () => {
    expect(markXp('wicked', 7, 1)).toEqual({ value: 8, triggered: true, reward: 'new_ability' });
    expect(markXp('wicked', 8, 1)).toEqual({ value: 8, triggered: false, reward: null });
    expect(markXp('reckless', 2, 1)).toEqual({ value: 3, triggered: true, reward: 'action_dot' });
    expect(markXp('guardian', 2, 1)).toEqual({ value: 3, triggered: true, reward: 'guardian_advance' });
    expect(markXp('reckless', 1, 1)).toEqual({ value: 2, triggered: false, reward: null });
  });

  it('derives limits from ability grants, callings, and sheet modes', () => {
    const standard = applyGrants('crafter', [
      { key: 'ingenuity' },
      { key: 'prototype', grants: { special_clock: 'prototype' } },
      {
        key: 'pack_mule',
        grants: { gear_slots: 2, defenses: 1, supply_slots: 1, restricted_supply_slots: 2 },
      },
      { key: 'sticky_fingers', grants: { gold_cap: 4 } },
      { key: 'defiler', grants: { special_clock: { name: 'defiler', segments: 4 } } },
      { key: 'crafty', grants: { extra_downtime_action: 'craft' } },
      { key: 'hunting_pet', grants: { replaces_minions: 'hunting_pet' } },
    ]);
    expect(standard).toEqual({
      goldCap: 4,
      maxHearts: 2,
      defenses: 3,
      gearSlots: 6,
      supplySlots: 3,
      restrictedSupplySlots: 2,
      extraDowntimeActions: ['craft'],
      replacesMinions: 'hunting_pet',
      specialClocks: [
        { name: 'prototype', segments: 6 },
        { name: 'defiler', segments: 4 },
      ],
    });

    const goldmonger = applyGrants('goldmonger', [{ key: 'lair_3' }, { key: 'sticky_fingers', grants: { gold_cap: 4 } }]);
    expect(goldmonger.goldCap).toBe(0);
    expect(goldmonger.maxHearts).toBe(3);

    const soloSticky = applyGrants('shadow', [{ key: 'sticky_fingers' }], 'solo');
    expect(soloSticky.goldCap).toBe(6);

    const valiant = applyGrants('warrior', [], 'valiant');
    expect(valiant.goldCap).toBe(5);

    const braineater = applyGrants('braineater', [{ key: 'thrall' }]);
    expect(braineater.replacesMinions).toBe('thrall');

    const doomseeker = applyGrants('doomseeker', []);
    expect(doomseeker.extraDowntimeActions).toEqual(['recruit']);
  });
});
