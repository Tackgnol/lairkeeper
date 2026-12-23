import { newId } from '@wo/contracts';
import { defaultCallingState } from '@wo/rules';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  beginCampaignCycle,
  campaigns,
  characters,
  createCampaign,
  createTestDb,
  getCampaignLayoutData,
  type TestDbHandle,
} from '#index';
import { takeTurn } from '#test-turn';

describe('beginCampaignCycle', () => {
  let handle: TestDbHandle;

  const addCampaign = () =>
    createCampaign(handle.db, { authUserId: 'gm', displayName: 'GM', name: 'First Lair' }, null);

  const begin = (campaign: Awaited<ReturnType<typeof addCampaign>>) =>
    takeTurn(handle.db, campaign, beginCampaignCycle);

  beforeAll(async () => {
    handle = await createTestDb();
  }, 30000);

  afterAll(async () => {
    await handle?.cleanup();
  }, 30000);

  it('begins the first cycle only once', async () => {
    const campaign = await addCampaign();
    const { events } = await begin(campaign);
    expect(events).toMatchObject([{ type: 'cycle.step_advanced' }]);
    await expect(begin(campaign)).rejects.toMatchObject({ code: 'cycleAlreadyBegun' });
  });

  it('leaves a character out of play as it was, and keeps its sheet reachable for the GM', async () => {
    const campaign = await addCampaign();
    const { campaignId, memberId } = campaign;
    const [retired, active] = [newId(), newId()];
    const base = {
      campaignId,
      memberId,
      callingKey: 'brute',
      race: 'goblin',
      hearts: 1,
      gold: 0,
      callingState: defaultCallingState('brute'),
    };
    const nav = () => getCampaignLayoutData(handle.db, campaignId, memberId);
    await handle.db
      .insert(characters)
      .values({ ...base, id: retired, name: 'Old', active: false, createdAt: new Date(1000) });
    expect(await nav()).toMatchObject({ firstCharacterId: retired, ownCharacterId: null });

    await handle.db.insert(characters).values({ ...base, id: active, name: 'New' });
    expect(await nav()).toMatchObject({ firstCharacterId: active, ownCharacterId: active });
    await begin(campaign);
    const load = (id: string) =>
      handle.db
        .select({ hearts: characters.hearts, gold: characters.gold })
        .from(characters)
        .where(eq(characters.id, id));
    expect(await load(retired)).toEqual([{ hearts: 1, gold: 0 }]);
    expect(await load(active)).toEqual([{ hearts: 2, gold: 1 }]);
  });

  it('refuses to restart a campaign already in a later cycle', async () => {
    const campaign = await addCampaign();
    await handle.db
      .update(campaigns)
      .set({ cycleNumber: 7 })
      .where(eq(campaigns.id, campaign.campaignId));
    await expect(begin(campaign)).rejects.toMatchObject({ code: 'cycleAlreadyBegun' });
  });
});
