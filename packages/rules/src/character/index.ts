import type {
  AbilityGrantData,
  AbilityGrants,
  AttributeKey,
  DerivedCharacterLimits,
  GoldGainResult,
  HarmState,
  SheetMode,
  SpecialClockGrant,
  StressChangeResult,
  XpMarkResult,
  XpReward,
  XpTrack,
} from '#character/character.models';

export * from '#character/character.schemas';
export * from '#character/character.models';

const XP_TRACK_RULES: Record<XpTrack, { max: number; reward: XpReward }> = {
  wicked: { max: 8, reward: 'new_ability' },
  reckless: { max: 3, reward: 'action_dot' },
  guardian: { max: 3, reward: 'guardian_advance' },
};

const BASE_LIMITS: DerivedCharacterLimits = {
  goldCap: 3,
  maxHearts: 2,
  defenses: 2,
  gearSlots: 4,
  supplySlots: 2,
  restrictedSupplySlots: 0,
  extraDowntimeActions: [],
  replacesMinions: null,
  specialClocks: [],
};

const MODE_GOLD_CAP: Record<SheetMode, number> = {
  standard: 3,
  solo: 5,
  valiant: 5,
};

/** Update stress within 0..6; hitting 6 sets feral, lowering below 6 clears feral. */
export function setStress(current: number, delta: number): StressChangeResult {
  const next = Math.min(6, Math.max(0, current + delta));
  return { stress: next, feral: next >= 6 };
}

/** Add gold up to the character's cap, spilling any excess into the dungeon hoard. */
export function addGold(currentGold: number, delta: number, goldCap: number): GoldGainResult {
  const cap = Math.max(0, goldCap);
  const raw = Math.max(0, currentGold + delta);
  if (raw <= cap) {
    return { gold: raw, hoardOverflow: 0 };
  }
  return { gold: cap, hoardOverflow: raw - cap };
}

/** Spend or restore dark hearts within 0..maxHearts. */
export function adjustHearts(current: number, delta: number, maxHearts: number): number {
  return Math.min(Math.max(0, maxHearts), Math.max(0, current + delta));
}

/** Apply shock to one attribute. */
export function applyShock(state: HarmState, attribute: AttributeKey): HarmState {
  return {
    ...state,
    shocked: { ...state.shocked, [attribute]: true },
  };
}

/** Consume shock on an attribute after rolling with it. */
export function consumeShock(state: HarmState, attribute: AttributeKey): HarmState {
  return {
    ...state,
    shocked: { ...state.shocked, [attribute]: false },
  };
}

/** Apply bloodied harm: shocks all three attributes; a second bloodied causes death. */
export function applyBloodied(state: HarmState): HarmState {
  if (state.bloodied) {
    return {
      shocked: { brains: true, muscles: true, guts: true },
      bloodied: true,
      dead: true,
    };
  }
  return {
    shocked: { brains: true, muscles: true, guts: true },
    bloodied: true,
    dead: false,
  };
}

/** Mark XP on wicked (8), reckless (3), or guardian (3) track and report advancement triggers. */
export function markXp(track: XpTrack, current: number, delta: number): XpMarkResult {
  const rule = XP_TRACK_RULES[track];
  const value = Math.min(rule.max, Math.max(0, current + delta));
  const triggered = value === rule.max && current < rule.max;
  return {
    value,
    triggered,
    reward: triggered ? rule.reward : null,
  };
}

function normalizeSpecialClock(
  clock: NonNullable<AbilityGrants['special_clock']>
): SpecialClockGrant {
  return typeof clock === 'string' ? { name: clock, segments: 6 } : clock;
}

function reduceAbilityGrant(
  limits: DerivedCharacterLimits,
  ability: AbilityGrantData,
  context: { callingKey: string; mode: SheetMode }
): DerivedCharacterLimits {
  const g = ability.grants;
  const stickyBonusCap =
    ability.key === 'sticky_fingers' ? (context.mode === 'solo' ? 6 : 4) : 0;
  const candidateGoldCap = Math.max(limits.goldCap, stickyBonusCap, g?.gold_cap ?? 0);

  return {
    goldCap: context.callingKey === 'goldmonger' ? 0 : candidateGoldCap,
    maxHearts: ability.key === 'lair_3' ? 3 : limits.maxHearts,
    defenses: limits.defenses + (g?.defenses ?? 0),
    gearSlots: limits.gearSlots + (g?.gear_slots ?? 0),
    supplySlots: limits.supplySlots + (g?.supply_slots ?? 0),
    restrictedSupplySlots: limits.restrictedSupplySlots + (g?.restricted_supply_slots ?? 0),
    extraDowntimeActions: g?.extra_downtime_action
      ? [...limits.extraDowntimeActions, g.extra_downtime_action]
      : limits.extraDowntimeActions,
    replacesMinions:
      g?.replaces_minions ?? (ability.key === 'thrall' ? 'thrall' : limits.replacesMinions),
    specialClocks: g?.special_clock
      ? [...limits.specialClocks, normalizeSpecialClock(g.special_clock)]
      : limits.specialClocks,
  };
}

/** Compute derived character limits from calling, sheet mode, and owned abilities. */
export function applyGrants(
  callingKey: string,
  abilities: readonly AbilityGrantData[],
  mode: SheetMode = 'standard'
): DerivedCharacterLimits {
  const initial: DerivedCharacterLimits = {
    ...BASE_LIMITS,
    goldCap: callingKey === 'goldmonger' ? 0 : MODE_GOLD_CAP[mode],
    extraDowntimeActions: callingKey === 'doomseeker' ? ['recruit'] : [],
  };

  return abilities.reduce(
    (limits, ability) => reduceAbilityGrant(limits, ability, { callingKey, mode }),
    initial
  );
}
