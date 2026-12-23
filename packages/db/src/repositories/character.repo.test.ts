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
  listCampaignCharacters,
  markCharacterXp,
  members,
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
    expect(await listCampaignCharacters(handle.db, campaignId)).toEqual([]);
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

  it("edits a GM's own character by default and any other by id", async () => {
    await as(gmId, 'gm', (turn) => updateCharacterStress(turn, 2));
    await as(gmId, 'gm', (turn) => updateCharacterStress(turn, 1, ids.skarra));
    expect((await load(ids.vex))?.stress).toBe(2);
    expect((await load(ids.skarra))?.stress).toBe(1);
  });

  it('edits the character the screens show when a member has two', async () => {
    // Stored after Vex but older, so a read that forgets to sort finds Vex.
    const twin = { ...(await load(ids.vex))!, id: newId(), name: 'Twin', createdAt: new Date(500) };
    await handle.db.insert(characters).values(twin);
    const actor = { memberId: gmId, role: 'gm' };
    const shown = await findActorCharacter(handle.db, campaignId, actor);
    expect(shown?.id).toBe(twin.id);
    expect((await getDowntimeData(handle.db, campaignId, actor)).character?.id).toBe(twin.id);
    await as(gmId, 'gm', (turn) =>
      chooseCharacterDowntime(turn, { activity: 'project', detail: '' })
    );
    expect((await load(twin.id))?.downtimeActivity).toBe('project');
    expect((await load(ids.vex))?.downtimeActivity).toBeNull();
  });

  it('logs what changed: the capped XP, the supply slot and the downtime choice', async () => {
    const { events } = await as('player', 'player', async (turn) => {
      await markCharacterXp(turn, { track: 'reckless', value: 8 });
      await markCharacterXp(turn, { track: 'wicked', value: -1 });
      await toggleCharacterSupply(turn, 0);
      await chooseCharacterDowntime(turn, { activity: 'recover', detail: '' });
      await clearCharacterDowntime(turn);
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
      as('player', 'player', (turn) => toggleCharacterSupply(turn, 5))
    ).rejects.toMatchObject({ name: 'NotFoundError' });
  });
});
