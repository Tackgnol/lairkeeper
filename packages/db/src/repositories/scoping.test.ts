import { defaultCallingState } from '@wo/rules';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  addDungeonRoom,
  addRoomLink,
  characters,
  createCampaign,
  createGmClock,
  createTestDb,
  getDungeon,
  markGmCompel,
  masterPlanSteps,
  moveDungeonRoom,
  removeRoomLink,
  tickCampaignClock,
  updateMasterPlanStep,
  type CampaignTurn,
  type TestDbHandle,
} from '#index';
import { takeTurn } from '#test-turn';

describe('ids from another campaign', () => {
  let handle: TestDbHandle;
  let here: Awaited<ReturnType<typeof createCampaign>>;
  const room = { own: '', foreign: '' };
  let foreignClock = '';

  const inCampaign = <T>(campaign: typeof here, fn: (turn: CampaignTurn) => Promise<T>) =>
    takeTurn(handle.db, campaign, fn);

  beforeAll(async () => {
    handle = await createTestDb();
    const add = (name: string) =>
      createCampaign(handle.db, { authUserId: 'gm', displayName: 'GM', name }, null);
    here = await add('Own Lair');
    const there = await add('Other Lair');
    const carve = (turn: CampaignTurn) => addDungeonRoom(turn, { name: 'Test Pit', tier: 1 });
    room.own = (await inCampaign(here, carve)).result;
    room.foreign = (await inCampaign(there, carve)).result;
    foreignClock = (await inCampaign(there, (turn) => createGmClock(turn, { name: 'Doom', size: 4 })))
      .result;
    await handle.db.insert(characters).values({
      id: 'foreign-character',
      campaignId: there.campaignId,
      memberId: there.memberId,
      callingKey: 'brute',
      race: 'goblin',
      name: 'Skarra',
      callingState: defaultCallingState('brute'),
    });
    await handle.db
      .insert(masterPlanSteps)
      .values({ id: 'foreign-step', campaignId: there.campaignId, position: 99 });
  }, 30000);

  afterAll(async () => {
    await handle?.cleanup();
  }, 30000);

  it.each<[string, (turn: CampaignTurn) => Promise<unknown>]>([
    ['link from', (turn) => addRoomLink(turn, { fromRoomId: room.foreign, toRoomId: room.own })],
    ['link to', (turn) => addRoomLink(turn, { fromRoomId: room.own, toRoomId: room.foreign })],
    ['link to itself', (turn) => addRoomLink(turn, { fromRoomId: room.foreign, toRoomId: room.foreign })],
    ['carve beside', (turn) => addDungeonRoom(turn, { name: 'Annex', tier: 1, linkToRoomId: room.foreign })],
    ['move', (turn) => moveDungeonRoom(turn, { roomId: room.foreign, x: 1, y: 1 })],
    ['tick', (turn) => tickCampaignClock(turn, foreignClock)],
    ['compel', (turn) => markGmCompel(turn, { characterId: 'foreign-character', kind: 'impulse', marked: true })],
    ['plan', (turn) => updateMasterPlanStep(turn, 'foreign-step', 'Mine now')],
  ])('are not found: %s', async (_name, fn) => {
    const before = await getDungeon(handle.db, here.campaignId);
    await expect(inCampaign(here, fn)).rejects.toMatchObject({ name: 'NotFoundError' });
    expect(await getDungeon(handle.db, here.campaignId)).toEqual(before);
  });

  it('leaves a room of this campaign linked to itself unchanged', async () => {
    const link = { fromRoomId: room.own, toRoomId: room.own };
    const { result, events } = await inCampaign(here, (turn) => addRoomLink(turn, link));
    expect({ result, events }).toEqual({ result: null, events: [] });
  });

  it('removes a link once and accepts a repeated click', async () => {
    const { result: annex } = await inCampaign(here, (turn) =>
      addDungeonRoom(turn, { name: 'Annex', tier: 1 })
    );
    const { result: linkId } = await inCampaign(here, (turn) =>
      addRoomLink(turn, { fromRoomId: room.own, toRoomId: annex })
    );
    const remove = () => inCampaign(here, (turn) => removeRoomLink(turn, linkId!));
    expect((await remove()).events).toHaveLength(1);
    expect((await remove()).events).toEqual([]);
  });
});
