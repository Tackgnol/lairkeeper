import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  commit,
  createCampaign,
  createCharacter,
  createTestDb,
  listCampaignCharacters,
  type TestDbHandle,
} from '#index';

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
      commit(
        handle.db,
        (ctx) =>
          createCharacter(ctx, campaignId, memberId, {
            callingKey: 'brute',
            name: 'Greedy',
            race: 'goblin',
            look: '',
            impulse: '',
            revelry: '',
            vileFriend: '',
            actionRatings: { scan: 2, tinker: 2, smash: 2, skulk: 2 },
          }),
        null
      )
    ).rejects.toMatchObject({ code: 'tooManyActionDots' });
    expect(await listCampaignCharacters(handle.db, campaignId)).toEqual([]);
  });
});
