import { newId } from '@wo/contracts';
import { defaultCallingState } from '@wo/rules';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  characters,
  chooseCharacterDowntime,
  clearCharacterDowntime,
  createCampaign,
  createCharacter,
  createTestDb,
  findActorCharacter,
  getDowntimeData,
  getSetup,
  listActiveCharacters,
  markCharacterXp,
  members,
  refCallings,
  setCharacterActive,
  toggleCharacterSupply,
  updateCharacterStress,
  type CampaignTurn,
  type TestDbHandle,
} from '#index';
import { takeTurn } from '#test-turn';

describe('createCharacter', () => {
  let handle: TestDbHandle;

  beforeAll(async () => {
    handle = await createTestDb();
  }, 30000);

  afterAll(async () => {
    await handle?.cleanup();
  }, 30000);

  it('refuses more action dots than the campaign allows', async () => {
    const { campaignId, memberId } = await createCampaign(
      handle.db,
      { authUserId: 'gm', displayName: 'GM', name: 'Dot Lair' },
      null
    );
    await expect(
      takeTurn(handle.db, { campaignId, memberId }, (turn) =>
        createCharacter(turn, {
          callingKey: 'brute',
          name: 'Greedy',
          race: 'goblin',
          look: '',
          impulse: '',
          revelry: '',
          vileFriend: '',
          actionRatings: { scan: 2, tinker: 2, smash: 2, skulk: 2 },
        })
      )
    ).rejects.toMatchObject({ code: 'tooManyActionDots' });
    expect(await listActiveCharacters(handle.db, campaignId)).toEqual([]);
  });
});

describe('editing characters', () => {
  let handle: TestDbHandle;
  let campaignId: string;
  let gmId: string;
  const ids = { skarra: newId(), vex: newId() };

  const as = <T>(memberId: string, role: 'gm' | 'player', fn: (turn: CampaignTurn) => Promise<T>) =>
    takeTurn(handle.db, { campaignId, memberId, role }, fn);
  const load = async (id: string) =>
    (await handle.db.select().from(characters).where(eq(characters.id, id)))[0];

  beforeAll(async () => {
    handle = await createTestDb();
    await handle.db.insert(refCallings).values({
      id: 'brute',
      key: 'brute',
      nameKey: 'brute',
      callingType: 'primal',
      tagline: '',
      data: { name: 'Brute', growth_paths: [{ key: 'path', name: 'Path' }] },
    });
    const created = await createCampaign(
      handle.db,
      { authUserId: 'gm', displayName: 'GM', name: 'Sheet Lair' },
      null
    );
    campaignId = created.campaignId;
    gmId = created.memberId;
    await handle.db
      .insert(members)
      .values({ id: 'player', campaignId, authUserId: 'p', displayName: 'P', role: 'player' });
    const base = {
      campaignId,
      callingKey: 'brute',
      race: 'goblin',
      callingState: defaultCallingState('brute'),
      supply: [{ label: 'Rope', used: false }],
    };
    await handle.db.insert(characters).values([
      { ...base, id: ids.skarra, memberId: 'player', name: 'Skarra', createdAt: new Date(1000) },
      { ...base, id: ids.vex, memberId: gmId, name: 'Vex', createdAt: new Date(2000) },
    ]);
  }, 30000);

  afterAll(async () => {
    await handle?.cleanup();
  }, 30000);

  it("refuses a player another member's character instead of editing their own", async () => {
    await expect(
      as('player', 'player', (turn) => updateCharacterStress(turn, 1, ids.vex))
    ).rejects.toMatchObject({ name: 'NotFoundError' });
    expect((await load(ids.skarra))?.stress).toBe(0);
  });

  it('lets the GM edit any character', async () => {
    await as(gmId, 'gm', (turn) => updateCharacterStress(turn, 2, ids.vex));
    await as(gmId, 'gm', (turn) => updateCharacterStress(turn, 1, ids.skarra));
    expect((await load(ids.vex))?.stress).toBe(2);
    expect((await load(ids.skarra))?.stress).toBe(1);
  });

  const draft = {
    callingKey: 'brute',
    name: 'Newt',
    race: 'goblin',
    look: '',
    impulse: '',
    revelry: '',
    vileFriend: '',
    actionRatings: {},
  } as const;
  const create = (memberId: string) =>
    as(memberId, 'player', (turn) => createCharacter(turn, draft));
  const setActive = (memberId: string, role: 'gm' | 'player', id: string, active: boolean) =>
    as(memberId, role, (turn) => setCharacterActive(turn, id, active));
  const addPlayer = async () => {
    const id = newId();
    await handle.db
      .insert(members)
      .values({ id, campaignId, authUserId: id, displayName: 'P', role: 'player' });
    return id;
  };

  it('gives a member one active character, even from a double click', async () => {
    const player = await addPlayer();
    const results = await Promise.allSettled([create(player), create(player)]);
    expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(results.find((result) => result.status === 'rejected')).toMatchObject({
      reason: { code: 'characterAlreadyActive' },
    });
  });

  it('swaps a character out of play for a new one that every screen then shows', async () => {
    const player = await addPlayer();
    const { result: old } = await create(player);
    const { events } = await setActive(player, 'player', old, false);
    expect(events).toMatchObject([{ type: 'character.active_changed', payload: { active: false } }]);
    expect((await setActive(player, 'player', old, false)).events).toEqual([]);
    const actor = { memberId: player, role: 'player' };
    expect(await findActorCharacter(handle.db, campaignId, actor)).toBeNull();

    const { result: next } = await create(player);
    await as(player, 'player', (turn) => updateCharacterStress(turn, 1, next));
    expect((await load(next))?.stress).toBe(1);
    expect((await getDowntimeData(handle.db, campaignId, actor)).character?.id).toBe(next);
    const setup = await getSetup(handle.db, campaignId);
    expect(setup?.roster.find((entry) => entry.member.id === player)?.character?.id).toBe(next);
  });

  it('keeps the sheet of a character out of play read-only', async () => {
    const player = await addPlayer();
    const { result: id } = await create(player);
    await setActive(gmId, 'gm', id, false);
    const before = await handle.db.select().from(characters).orderBy(characters.id);
    for (const edit of [
      (turn: CampaignTurn) => updateCharacterStress(turn, 1, id),
      (turn: CampaignTurn) =>
        chooseCharacterDowntime(turn, { characterId: id, activity: 'recover', detail: '' }),
      (turn: CampaignTurn) => clearCharacterDowntime(turn, id),
    ]) {
      await expect(as(gmId, 'gm', edit)).rejects.toMatchObject({ code: 'characterOutOfPlay' });
    }
    expect(await handle.db.select().from(characters).orderBy(characters.id)).toEqual(before);
  });

  it('lets only the GM return a character, and only when the member has no other', async () => {
    const player = await addPlayer();
    const { result: old } = await create(player);
    await expect(setActive('player', 'player', old, false)).rejects.toMatchObject({
      name: 'NotFoundError',
    });
    await setActive(player, 'player', old, false);
    const { result: next } = await create(player);
    await expect(setActive(gmId, 'gm', old, true)).rejects.toMatchObject({
      code: 'characterAlreadyActive',
    });
    await setActive(gmId, 'gm', next, false);
    await expect(setActive(player, 'player', old, true)).rejects.toMatchObject({
      name: 'NotFoundError',
    });
    await setActive(gmId, 'gm', old, true);
    expect((await load(old))?.active).toBe(true);
  });

  it('logs what changed: the capped XP, the supply slot and the downtime choice', async () => {
    const { events } = await as('player', 'player', async (turn) => {
      await markCharacterXp(turn, { track: 'reckless', value: 8 }, ids.skarra);
      await markCharacterXp(turn, { track: 'wicked', value: -1 }, ids.skarra);
      await toggleCharacterSupply(turn, 0, ids.skarra);
      await chooseCharacterDowntime(turn, {
        characterId: ids.skarra,
        activity: 'recover',
        detail: '',
      });
      await clearCharacterDowntime(turn, ids.skarra);
    });
    expect(events).toMatchObject([
      { type: 'character.xp_marked', payload: { track: 'reckless', value: 3 } },
      { type: 'character.xp_marked', payload: { track: 'wicked', value: 0 } },
      { type: 'character.supply_changed', payload: { slotIndex: 0, used: true } },
      { type: 'character.downtime_changed', payload: { activity: 'recover' } },
      { type: 'character.downtime_changed', payload: { activity: null } },
    ]);
    expect((await load(ids.skarra))?.recklessXp).toBe(3);
    await expect(
      as('player', 'player', (turn) => toggleCharacterSupply(turn, 5, ids.skarra))
    ).rejects.toMatchObject({ name: 'NotFoundError' });
  });
});
