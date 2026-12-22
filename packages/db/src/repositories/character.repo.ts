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
import { and, asc, eq } from 'drizzle-orm';
import type { Database, DbTransaction } from '#client';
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
import { NotFoundError, RuleRefusedError, type CommitContext } from '#tx';

export interface CharacterActor {
  role: string;
  memberId: string | null;
}

/** Resolve the character row the current actor may edit (GM targets explicit id or first PC, player targets own PC). */
async function findEditableCharacter(
  tx: DbTransaction,
  campaignId: string,
  actor: CharacterActor,
  characterId?: string
) {
  const charRows = await tx
    .select()
    .from(characters)
    .where(eq(characters.campaignId, campaignId))
    .orderBy(asc(characters.createdAt));
  if (actor.role === ROLE.Gm) {
    return characterId ? charRows.find((c) => c.id === characterId) : charRows[0];
  }
  return charRows.find((c) => c.memberId === actor.memberId);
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
        })
        .from(characters)
        .where(eq(characters.campaignId, campaignId))
        .orderBy(asc(characters.createdAt)),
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

/** Find a member's character in a campaign, or null if none exists yet. */
export async function getCharacterForMember(
  db: Database,
  campaignId: string,
  memberId: string
) {
  const rows = await db
    .select()
    .from(characters)
    .where(and(eq(characters.campaignId, campaignId), eq(characters.memberId, memberId)));
  return rows[0] ?? null;
}

export type CharacterRecord = NonNullable<Awaited<ReturnType<typeof getCharacterForMember>>>;

/** List all characters in a campaign in creation order. */
export async function listCampaignCharacters(db: Database, campaignId: string) {
  return db
    .select()
    .from(characters)
    .where(eq(characters.campaignId, campaignId))
    .orderBy(asc(characters.createdAt));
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
  let ownChar = actor.memberId
    ? await getCharacterForMember(db, campaignId, actor.memberId)
    : null;
  if (!ownChar && actor.role === ROLE.Gm) {
    const all = await listCampaignCharacters(db, campaignId);
    ownChar = all[0] ?? null;
  }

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
  commitCtx: CommitContext,
  campaignId: string,
  memberId: string,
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
  const characterId = newId<CharacterId>();
  const callingState = defaultCallingState(input.callingKey);

  const [campaign] = await commitCtx.tx
    .select({ startingActionDots: campaigns.startingActionDots })
    .from(campaigns)
    .where(eq(campaigns.id, campaignId));
  if (!campaign) {
    throw new NotFoundError('campaign not found');
  }
  const spentDots = Object.values(input.actionRatings).reduce((sum, dots) => sum + dots, 0);
  if (spentDots > campaign.startingActionDots) {
    throw new RuleRefusedError(
      'tooManyActionDots',
      'ratingsJson',
      'More action dots spent than the campaign allows'
    );
  }

  const [[callingRow], coreAbilities] = await Promise.all([
    commitCtx.tx.select().from(refCallings).where(eq(refCallings.key, input.callingKey)),
    commitCtx.tx.select().from(refAbilities).where(eq(refAbilities.callingKey, input.callingKey)),
  ]);
  if (!callingRow) {
    throw new Error(`Unknown calling '${input.callingKey}'`);
  }
  const callingData = refCallingDataSchema.parse(callingRow.data);
  const core = coreAbilities.find((a) => a.core);
  if (!core && !callingData.growth_paths?.length) {
    throw new Error(`Missing core ability for calling '${input.callingKey}'`);
  }

  await commitCtx.tx.insert(characters).values({
    id: characterId,
    campaignId,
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
    await commitCtx.tx.insert(characterAbilities).values({
      id: newId(),
      characterId,
      abilityKey: core.key,
      name: coreData.name,
      effect: coreData.effect,
      core: true,
    });
  }

  await commitCtx.writeEvent(campaignId, memberId, {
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

/** Adjust a character's stress by delta (handling feral threshold) and emit character.stress_changed. */
export async function updateCharacterStress(
  commitCtx: CommitContext,
  campaignId: string,
  actor: CharacterActor,
  delta: number,
  characterId?: string
): Promise<void> {
  const target = await findEditableCharacter(commitCtx.tx, campaignId, actor, characterId);
  if (!target) {
    return;
  }
  const next = setStress(target.stress, delta);
  await commitCtx.tx
    .update(characters)
    .set({ stress: next.stress, feral: next.feral })
    .where(eq(characters.id, target.id));
  await commitCtx.writeEvent(campaignId, actor.memberId, {
    type: 'character.stress_changed',
    visibility: 'all',
    payload: { characterId: target.id as CharacterId, stress: next.stress, feral: next.feral },
  });
}

/** Set a character's dark hearts count (clamped 0..3) and emit character.heart_spent. */
export async function updateCharacterHearts(
  commitCtx: CommitContext,
  campaignId: string,
  actor: CharacterActor,
  hearts: number,
  characterId?: string
): Promise<void> {
  const target = await findEditableCharacter(commitCtx.tx, campaignId, actor, characterId);
  if (!target) {
    return;
  }
  const clamped = adjustHearts(hearts, 0, 3);
  await commitCtx.tx.update(characters).set({ hearts: clamped }).where(eq(characters.id, target.id));
  await commitCtx.writeEvent(campaignId, actor.memberId, {
    type: 'character.heart_spent',
    visibility: 'all',
    payload: { characterId: target.id as CharacterId, hearts: clamped },
  });
}

/** Set or clear a character's shocked attribute and emit character.shock_changed. */
export async function updateCharacterShock(
  commitCtx: CommitContext,
  campaignId: string,
  actor: CharacterActor,
  shockedAttribute: 'brains' | 'muscles' | 'guts' | null,
  characterId?: string
): Promise<void> {
  const target = await findEditableCharacter(commitCtx.tx, campaignId, actor, characterId);
  if (!target) {
    return;
  }
  await commitCtx.tx
    .update(characters)
    .set({ shockedAttribute })
    .where(eq(characters.id, target.id));
  await commitCtx.writeEvent(campaignId, actor.memberId, {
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
  commitCtx: CommitContext,
  campaignId: string,
  actor: CharacterActor,
  bloodied: boolean,
  characterId?: string
): Promise<void> {
  const target = await findEditableCharacter(commitCtx.tx, campaignId, actor, characterId);
  if (!target) {
    return;
  }
  await commitCtx.tx.update(characters).set({ bloodied }).where(eq(characters.id, target.id));
  await commitCtx.writeEvent(campaignId, actor.memberId, {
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
  commitCtx: CommitContext,
  campaignId: string,
  actor: CharacterActor,
  input: { track: 'wicked' | 'reckless'; value: number },
  characterId?: string
): Promise<void> {
  const target = await findEditableCharacter(commitCtx.tx, campaignId, actor, characterId);
  if (!target) {
    return;
  }
  const patch =
    input.track === 'wicked'
      ? { wickedXp: Math.min(8, input.value) }
      : { recklessXp: Math.min(3, input.value) };
  await commitCtx.tx.update(characters).set(patch).where(eq(characters.id, target.id));
  await commitCtx.writeEvent(campaignId, actor.memberId, {
    type: 'character.xp_marked',
    visibility: 'all',
    payload: {
      characterId: target.id as CharacterId,
      track: input.track,
      value: input.value,
    },
  });
}

/** Toggle a character's supply slot used flag. */
export async function toggleCharacterSupply(
  commitCtx: CommitContext,
  campaignId: string,
  actor: CharacterActor,
  slotIndex: number,
  characterId?: string
): Promise<void> {
  const target = await findEditableCharacter(commitCtx.tx, campaignId, actor, characterId);
  if (!target) {
    return;
  }
  const nextSupply = target.supply.map((slot, idx) =>
    idx === slotIndex ? { ...slot, used: !slot.used } : slot
  );
  await commitCtx.tx
    .update(characters)
    .set({ supply: nextSupply })
    .where(eq(characters.id, target.id));
  await commitCtx.writeEvent(campaignId, actor.memberId, {
    type: 'character.stress_changed',
    visibility: 'all',
    payload: {
      characterId: target.id as CharacterId,
      stress: target.stress,
      feral: target.feral,
    },
  });
}

/** Roll an action pool for a character (spending a dark heart and clearing matching shock if applicable). */
export async function rollCharacterAction(
  commitCtx: CommitContext,
  campaignId: string,
  actor: CharacterActor,
  input: {
    actionKey: string;
    attributeKey: 'brains' | 'muscles' | 'guts';
    spendHeart: boolean;
    mode: 'app' | 'table';
  },
  roll: RollPoolFn,
  characterId?: string
): Promise<RollResult | null> {
  const target = await findEditableCharacter(commitCtx.tx, campaignId, actor, characterId);
  if (!target) {
    return null;
  }

  const rating = target.actionRatings[input.actionKey] ?? 0;
  const spendHeart = input.spendHeart && target.hearts > 0;
  const shocked = target.shockedAttribute === input.attributeKey;
  const pool = actionPool({ rating, spendHeart, shocked });
  const result = input.mode === 'app' ? await roll(pool) : null;

  await commitCtx.tx
    .update(characters)
    .set({
      hearts: spendHeart ? Math.max(0, target.hearts - 1) : target.hearts,
      shockedAttribute: shocked ? null : target.shockedAttribute,
    })
    .where(eq(characters.id, target.id));

  await commitCtx.writeEvent(campaignId, actor.memberId, {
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
  commitCtx: CommitContext,
  campaignId: string,
  actor: CharacterActor,
  input: { activity: string; detail: string; newClockName?: string }
): Promise<void> {
  const target = await findEditableCharacter(commitCtx.tx, campaignId, actor);
  if (!target) {
    return;
  }

  await commitCtx.tx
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
    await commitCtx.tx.insert(clocks).values({
      id: clockId,
      campaignScopeId: campaignId,
      name: trimmed,
      subtitle: `${target.name} project`,
      size: 4,
      filled: 0,
      characterId: target.id,
      gmOnly: false,
    });
    await commitCtx.writeEvent(campaignId, actor.memberId, {
      type: 'clock.created',
      visibility: 'all',
      payload: { clockId, name: trimmed, size: 4, gmOnly: false },
    });
  }

  await commitCtx.writeEvent(campaignId, actor.memberId, {
    type: 'character.stress_changed',
    visibility: 'all',
    payload: {
      characterId: target.id as CharacterId,
      stress: target.stress,
      feral: target.feral,
    },
  });
}

/** Clear a character's current downtime selection. */
export async function clearCharacterDowntime(
  commitCtx: CommitContext,
  campaignId: string,
  actor: CharacterActor
): Promise<void> {
  const target = await findEditableCharacter(commitCtx.tx, campaignId, actor);
  if (!target) {
    return;
  }
  await commitCtx.tx
    .update(characters)
    .set({ downtimeActivity: null, downtimeDetail: '', downtimeDone: false })
    .where(eq(characters.id, target.id));
  await commitCtx.writeEvent(campaignId, actor.memberId, {
    type: 'character.stress_changed',
    visibility: 'all',
    payload: {
      characterId: target.id as CharacterId,
      stress: target.stress,
      feral: target.feral,
    },
  });
}
