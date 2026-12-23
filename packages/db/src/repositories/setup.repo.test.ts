import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  beginCampaignCycle,
  campaigns,
  createCampaign,
  createTestDb,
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

  it('refuses to restart a campaign already in a later cycle', async () => {
    const campaign = await addCampaign();
    await handle.db
      .update(campaigns)
      .set({ cycleNumber: 7 })
      .where(eq(campaigns.id, campaign.campaignId));
    await expect(begin(campaign)).rejects.toMatchObject({ code: 'cycleAlreadyBegun' });
  });
});
