import {
  callingPortraitFor,
  newId,
  raceTokenFor,
  ROLE,
  type CharacterId,
  type ClockId,
  type MemberId,
  type RollResult,
} from '@wo/contracts';
import {
  actionPool,
  adjustHearts,
  applyGrants,
  defaultCallingState,
  setStress,
  type CallingKey,
  type RollPoolFn,
} from '@wo/rules';
import { and, asc, desc, eq } from 'drizzle-orm';
import type { Database, DbClient } from '#client';
import {
  refAbilityDataSchema,
  refCallingDataSchema,
  refDowntimeActivityDataSchema,
  refPersonalityListsSchema,
} from '#integrity';
import {
  campaigns,
  characterAbilities,
  characters,
  clocks,
  minionPacks,
  refAbilities,
  refCallings,
  refDowntimeActivities,
  refRulesDocuments,
} from '#schema';
import { NotFoundError, RuleRefusedError, type CampaignTurn } from '#tx';

export interface CharacterActor {
  role: string;
  memberId: string | null;
}

/** Oldest first; the id settles ties, so every screen and edit agrees on which character comes first. */
export const characterOrder = [asc(characters.createdAt), asc(characters.id)];

/** Select a campaign's characters in play; a member has at most one, enforced by `characters_active_member_uidx`. */
export const activeInCampaign = (campaignId: string) =>
  and(eq(characters.campaignId, campaignId), eq(characters.active, true));

/** The character this actor sees when none is named: their active one, or for a GM without one the campaign's oldest active. */
export async function findActorCharacter(
  db: DbClient,
  campaignId: string,
  actor: CharacterActor
) {
  const own = actor.memberId ? await getCharacterForMember(db, campaignId, actor.memberId) : null;
  if (own || actor.role !== ROLE.Gm) {
    return own;
  }
  return (await listActiveCharacters(db, campaignId))[0] ?? null;
}

/** Lock the campaign and load a character this actor controls: any for the GM, only their own for players. */
async function requireControlledCharacter(turn: CampaignTurn, characterId?: string) {
  await turn.lockCampaign();
  const target = characterId
    ? await turn.require(characters, characterId)
    : await findActorCharacter(turn.tx, turn.campaignId, turn.actor);
  if (!target || (turn.actor.role !== ROLE.Gm && target.memberId !== turn.actor.memberId)) {
    throw new NotFoundError('no such character this actor may edit');
  }
  return target;
}

/** Load a controlled character that is still in play; the sheet of one that is not is read-only. */
async function requireEditableCharacter(turn: CampaignTurn, characterId?: string) {
  const target = await requireControlledCharacter(turn, characterId);
  if (!target.active) {
    throw new RuleRefusedError('characterOutOfPlay', 'form', 'This character is out of play');
  }
  return target;
}

async function refuseSecondActiveCharacter(turn: CampaignTurn, memberId: string): Promise<void> {
  if (await getCharacterForMember(turn.tx, turn.campaignId, memberId)) {
    throw new RuleRefusedError(
      'characterAlreadyActive',
      'form',
      'This member already has an active character'
    );
  }
}

/** Load a single character sheet with abilities, project clocks, and minion packs (WO-068 / WO-071). */
export async function getCharacterSheet(
  db: Database,
  campaignId: string,
  characterId: string
) {
  const [campaignRow] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId));
  if (!campaignRow) {
    return null;
  }

  const [charRow] = await db
    .select()
    .from(characters)
    .where(and(eq(characters.id, characterId), eq(characters.campaignId, campaignId)));
  if (!charRow) {
    return null;
  }

  const [abilityRows, clockRows, packRows, allCharacters, callingRows, refAbilityRows] =
    await Promise.all([
      db
        .select()
        .from(characterAbilities)
        .where(eq(characterAbilities.characterId, characterId))
        .orderBy(asc(characterAbilities.name)),
      db.select().from(clocks).where(eq(clocks.characterId, characterId)),
      db.select().from(minionPacks).where(eq(minionPacks.ownerCharacterId, characterId)),
      db
        .select({
          id: characters.id,
          name: characters.name,
          callingKey: characters.callingKey,
          race: characters.race,
          portraitFile: characters.portraitFile,
          memberId: characters.memberId,
          active: characters.active,
        })
        .from(characters)
        .where(eq(characters.campaignId, campaignId))
        .orderBy(desc(characters.active), ...characterOrder),
      db.select().from(refCallings).where(eq(refCallings.key, charRow.callingKey)),
      db.select().from(refAbilities).where(eq(refAbilities.callingKey, charRow.callingKey)),
    ]);

  return {
    campaign: campaignRow,
    character: charRow,
    abilities: abilityRows,
    clocks: clockRows,
    minionPacks: packRows,
    partyCharacters: allCharacters,
    callingRef: callingRows[0] ?? null,
    callingAbilitiesRef: refAbilityRows,
  };
}

export type CharacterSheetData = NonNullable<Awaited<ReturnType<typeof getCharacterSheet>>>;

/** Find a member's active character in a campaign, or null if they have none. */
export async function getCharacterForMember(
  db: DbClient,
  campaignId: string,
  memberId: string
) {
  const rows = await db
    .select()
    .from(characters)
    .where(and(activeInCampaign(campaignId), eq(characters.memberId, memberId)));
  return rows[0] ?? null;
}

export type CharacterRecord = NonNullable<Awaited<ReturnType<typeof getCharacterForMember>>>;

/** List the characters in play in a campaign in creation order. */
export async function listActiveCharacters(db: DbClient, campaignId: string) {
  return db
    .select()
    .from(characters)
    .where(activeInCampaign(campaignId))
    .orderBy(...characterOrder);
}

/** Load reference callings, core abilities, and personality lists for the character builder (WO-070). */
export async function getBuildWizardData(db: Database, campaignId: string) {
  const [[camp], callingRows, abilityRows, personalityRows] = await Promise.all([
    db
      .select({ startingActionDots: campaigns.startingActionDots })
      .from(campaigns)
      .where(eq(campaigns.id, campaignId)),
    db.select().from(refCallings).orderBy(asc(refCallings.key)),
    db.select().from(refAbilities).where(eq(refAbilities.core, true)),
    db.select().from(refRulesDocuments).where(eq(refRulesDocuments.key, 'personality_lists')),
  ]);

  if (!camp) {
    return null;
  }

  const coreByCalling = new Map(abilityRows.map((a) => [a.callingKey, a]));
  const personalityDoc = personalityRows[0];
  if (!personalityDoc) {
    throw new Error("Missing required reference document 'personality_lists'");
  }
  const personality = refPersonalityListsSchema.parse(personalityDoc.data);

  return {
    startingActionDots: camp.startingActionDots,
    callings: callingRows.map((c) => {
      const callingData = refCallingDataSchema.parse(c.data);
      const core = coreByCalling.get(c.key);
      if (core) {
        const coreData = refAbilityDataSchema.parse(core.data);
        return {
          key: c.key,
          name: callingData.name,
          tagline: c.tagline,
          isUnique: c.callingType === 'unique_monster',
          coreAbilityName: coreData.name,
          coreAbilityEffect: coreData.effect,
          portraitFile: callingPortraitFor(c.key),
        };
      }
      const growthRule = callingData.sheet_differences?.growth_paths_rule;
      if (callingData.growth_paths?.length && growthRule) {
        return {
          key: c.key,
          name: callingData.name,
          tagline: c.tagline,
          isUnique: c.callingType === 'unique_monster',
          coreAbilityName: 'Growth Paths',
          coreAbilityEffect: growthRule,
          portraitFile: callingPortraitFor(c.key),
        };
      }
      throw new Error(`Missing core ability or growth_paths for calling '${c.key}'`);
    }),
    impulses: personality.pc_dark_impulses,
    revelries: personality.pc_revelries,
  };
}

export type BuildWizardData = NonNullable<Awaited<ReturnType<typeof getBuildWizardData>>>;

/** Load character downtime activities, project clocks, and extra granted downtime slots (WO-074). */
export async function getDowntimeData(
  db: Database,
  campaignId: string,
  actor: CharacterActor
) {
  const ownChar = await findActorCharacter(db, campaignId, actor);

  const [activityRows, clockRows, ownedAbilities, refAbilityRows] = await Promise.all([
    db.select().from(refDowntimeActivities).orderBy(asc(refDowntimeActivities.key)),
    ownChar
      ? db.select().from(clocks).where(eq(clocks.characterId, ownChar.id))
      : Promise.resolve([]),
    ownChar
      ? db
          .select()
          .from(characterAbilities)
          .where(eq(characterAbilities.characterId, ownChar.id))
      : Promise.resolve([]),
    db.select().from(refAbilities),
  ]);

  const refByKey = new Map(refAbilityRows.map((a) => [a.key, a]));
  const grants = ownChar
    ? applyGrants(
        ownChar.callingKey,
        ownedAbilities.map((a) => ({
          key: a.abilityKey,
          grants: refByKey.get(a.abilityKey)?.grants ?? undefined,
        }))
      )
    : null;

  return {
    character: ownChar
      ? {
          id: ownChar.id,
          name: ownChar.name,
          downtimeActivity: ownChar.downtimeActivity,
          downtimeDetail: ownChar.downtimeDetail,
          extraSlots: grants?.extraDowntimeActions ?? [],
        }
      : null,
    activities: activityRows.map((a) => ({
      key: a.key,
      name: refDowntimeActivityDataSchema.parse(a.data).name,
    })),
    clocks: clockRows.map((c) => ({
      id: c.id,
      name: c.name,
      filled: c.filled,
      size: c.size,
    })),
  };
}

export type DowntimeScreenData = Awaited<ReturnType<typeof getDowntimeData>>;

/** Create a new Wicked One character with its calling's core ability and emit character.created. */
export async function createCharacter(
  turn: CampaignTurn,
  input: {
    callingKey: CallingKey;
    name: string;
    race: string;
    look: string;
    impulse: string;
    revelry: string;
    vileFriend: string;
    actionRatings: Record<string, number>;
  }
): Promise<CharacterId> {
  const campaign = await turn.lockCampaign();
  const { memberId } = turn.actor;
  if (!memberId) {
    throw new NotFoundError('only members can have a character');
  }
  await refuseSecondActiveCharacter(turn, memberId);
  const characterId = newId<CharacterId>();
  const callingState = defaultCallingState(input.callingKey);
  const spentDots = Object.values(input.actionRatings).reduce((sum, dots) => sum + dots, 0);
  if (spentDots > campaign.startingActionDots) {
    throw new RuleRefusedError(
      'tooManyActionDots',
      'ratingsJson',
      'More action dots spent than the campaign allows'
    );
  }

  const [[callingRow], coreAbilities] = await Promise.all([
    turn.tx.select().from(refCallings).where(eq(refCallings.key, input.callingKey)),
    turn.tx.select().from(refAbilities).where(eq(refAbilities.callingKey, input.callingKey)),
  ]);
  if (!callingRow) {
    throw new Error(`Unknown calling '${input.callingKey}'`);
  }
  const callingData = refCallingDataSchema.parse(callingRow.data);
  const core = coreAbilities.find((a) => a.core);
  if (!core && !callingData.growth_paths?.length) {
    throw new Error(`Missing core ability for calling '${input.callingKey}'`);
  }

  await turn.tx.insert(characters).values({
    id: characterId,
    campaignId: turn.campaignId,
    memberId,
    callingKey: input.callingKey,
    race: input.race,
    name: input.name,
    look: input.look,
    impulse: input.impulse,
    revelry: input.revelry,
    vileFriend: input.vileFriend,
    hearts: 2,
    gold: 1,
    callingState,
    actionRatings: input.actionRatings,
    portraitFile: callingPortraitFor(input.callingKey),
    raceTokenFile: raceTokenFor(input.race),
  });

  if (core) {
    const coreData = refAbilityDataSchema.parse(core.data);
    await turn.tx.insert(characterAbilities).values({
      id: newId(),
      characterId,
      abilityKey: core.key,
      name: coreData.name,
      effect: coreData.effect,
      core: true,
    });
  }

  await turn.emit({
    type: 'character.created',
    visibility: 'all',
    payload: {
      characterId,
      memberId: memberId as MemberId,
      name: input.name,
      callingKey: input.callingKey,
    },
  });

  return characterId;
}

/** Take a character out of play when it dies or retires, or let the GM return it; the sheet is kept either way. */
export async function setCharacterActive(
  turn: CampaignTurn,
  characterId: string,
  active: boolean
): Promise<void> {
  const target = await requireControlledCharacter(turn, characterId);
  if (active && turn.actor.role !== ROLE.Gm) {
    throw new NotFoundError('only the GM returns characters to play');
  }
  if (target.active === active) {
    return;
  }
  if (active) {
    await refuseSecondActiveCharacter(turn, target.memberId);
  }
  await turn.tx.update(characters).set({ active }).where(eq(characters.id, target.id));
  await turn.emit({
    type: 'character.active_changed',
    visibility: 'all',
    payload: { characterId: target.id as CharacterId, active },
  });
}

/** Adjust a character's stress by delta (handling feral threshold) and emit character.stress_changed. */
export async function updateCharacterStress(
  turn: CampaignTurn,
  delta: number,
  characterId?: string
): Promise<void> {
  const target = await requireEditableCharacter(turn, characterId);
  const next = setStress(target.stress, delta);
  await turn.tx
    .update(characters)
    .set({ stress: next.stress, feral: next.feral })
    .where(eq(characters.id, target.id));
  await turn.emit({
    type: 'character.stress_changed',
    visibility: 'all',
    payload: { characterId: target.id as CharacterId, stress: next.stress, feral: next.feral },
  });
}

/** Set a character's dark hearts count (clamped 0..3) and emit character.heart_spent. */
export async function updateCharacterHearts(
  turn: CampaignTurn,
  hearts: number,
  characterId?: string
): Promise<void> {
  const target = await requireEditableCharacter(turn, characterId);
  const clamped = adjustHearts(hearts, 0, 3);
  await turn.tx.update(characters).set({ hearts: clamped }).where(eq(characters.id, target.id));
  await turn.emit({
    type: 'character.heart_spent',
    visibility: 'all',
    payload: { characterId: target.id as CharacterId, hearts: clamped },
  });
}

/** Set or clear a character's shocked attribute and emit character.shock_changed. */
export async function updateCharacterShock(
  turn: CampaignTurn,
  shockedAttribute: 'brains' | 'muscles' | 'guts' | null,
  characterId?: string
): Promise<void> {
  const target = await requireEditableCharacter(turn, characterId);
  await turn.tx
    .update(characters)
    .set({ shockedAttribute })
    .where(eq(characters.id, target.id));
  await turn.emit({
    type: 'character.shock_changed',
    visibility: 'all',
    payload: {
      characterId: target.id as CharacterId,
      shockedAttribute,
      bloodied: target.bloodied,
    },
  });
}

/** Toggle a character's bloodied condition and emit character.shock_changed. */
export async function updateCharacterBloodied(
  turn: CampaignTurn,
  bloodied: boolean,
  characterId?: string
): Promise<void> {
  const target = await requireEditableCharacter(turn, characterId);
  await turn.tx.update(characters).set({ bloodied }).where(eq(characters.id, target.id));
  await turn.emit({
    type: 'character.shock_changed',
    visibility: 'all',
    payload: {
      characterId: target.id as CharacterId,
      shockedAttribute: target.shockedAttribute,
      bloodied,
    },
  });
}

/** Update a character's wicked or reckless XP track and emit character.xp_marked. */
export async function markCharacterXp(
  turn: CampaignTurn,
  input: { track: 'wicked' | 'reckless'; value: number },
  characterId?: string
): Promise<void> {
  const target = await requireEditableCharacter(turn, characterId);
  const value = Math.max(0, Math.min(input.track === 'wicked' ? 8 : 3, input.value));
  await turn.tx
    .update(characters)
    .set(input.track === 'wicked' ? { wickedXp: value } : { recklessXp: value })
    .where(eq(characters.id, target.id));
  await turn.emit({
    type: 'character.xp_marked',
    visibility: 'all',
    payload: {
      characterId: target.id as CharacterId,
      track: input.track,
      value,
    },
  });
}

/** Toggle a character's supply slot used flag. */
export async function toggleCharacterSupply(
  turn: CampaignTurn,
  slotIndex: number,
  characterId?: string
): Promise<void> {
  const target = await requireEditableCharacter(turn, characterId);
  const slot = target.supply[slotIndex];
  if (!slot) {
    throw new NotFoundError('supply slot not found');
  }
  const used = !slot.used;
  await turn.tx
    .update(characters)
    .set({ supply: target.supply.with(slotIndex, { ...slot, used }) })
    .where(eq(characters.id, target.id));
  await turn.emit({
    type: 'character.supply_changed',
    visibility: 'all',
    payload: { characterId: target.id as CharacterId, slotIndex, used },
  });
}

/** Roll an action pool for a character (spending a dark heart and clearing matching shock if applicable). */
export async function rollCharacterAction(
  turn: CampaignTurn,
  input: {
    actionKey: string;
    attributeKey: 'brains' | 'muscles' | 'guts';
    spendHeart: boolean;
    mode: 'app' | 'table';
  },
  roll: RollPoolFn,
  characterId?: string
): Promise<RollResult | null> {
  const target = await requireEditableCharacter(turn, characterId);

  const rating = target.actionRatings[input.actionKey] ?? 0;
  const spendHeart = input.spendHeart && target.hearts > 0;
  const shocked = target.shockedAttribute === input.attributeKey;
  const pool = actionPool({ rating, spendHeart, shocked });
  const result = input.mode === 'app' ? await roll(pool) : null;

  await turn.tx
    .update(characters)
    .set({
      hearts: spendHeart ? Math.max(0, target.hearts - 1) : target.hearts,
      shockedAttribute: shocked ? null : target.shockedAttribute,
    })
    .where(eq(characters.id, target.id));

  await turn.emit({
    type: 'roll.made',
    visibility: 'all',
    payload: {
      actorName: target.name,
      purpose: 'action',
      label: input.actionKey,
      pool,
      mode: input.mode,
      result,
    },
  });

  return result;
}

/** Save a character's downtime activity choice and optionally create a 4-segment project clock. */
export async function chooseCharacterDowntime(
  turn: CampaignTurn,
  input: { activity: string; detail: string; newClockName?: string }
): Promise<void> {
  const target = await requireEditableCharacter(turn);

  await turn.tx
    .update(characters)
    .set({
      downtimeActivity: input.activity,
      downtimeDetail: input.detail,
      downtimeDone: false,
    })
    .where(eq(characters.id, target.id));

  if (input.newClockName && input.newClockName.trim().length > 0) {
    const trimmed = input.newClockName.trim();
    const clockId = newId<ClockId>();
    await turn.tx.insert(clocks).values({
      id: clockId,
      campaignScopeId: turn.campaignId,
      name: trimmed,
      subtitle: `${target.name} project`,
      size: 4,
      filled: 0,
      characterId: target.id,
      gmOnly: false,
    });
    await turn.emit({
      type: 'clock.created',
      visibility: 'all',
      payload: { clockId, name: trimmed, size: 4, gmOnly: false },
    });
  }

  await turn.emit({
    type: 'character.downtime_changed',
    visibility: 'all',
    payload: { characterId: target.id as CharacterId, activity: input.activity },
  });
}

/** Clear a character's current downtime selection. */
export async function clearCharacterDowntime(turn: CampaignTurn): Promise<void> {
  const target = await requireEditableCharacter(turn);
  await turn.tx
    .update(characters)
    .set({ downtimeActivity: null, downtimeDetail: '', downtimeDone: false })
    .where(eq(characters.id, target.id));
  await turn.emit({
    type: 'character.downtime_changed',
    visibility: 'all',
    payload: { characterId: target.id as CharacterId, activity: null },
  });
}
