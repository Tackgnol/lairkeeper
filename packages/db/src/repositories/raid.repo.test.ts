import { newId } from '@wo/contracts';
import { asc, eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  campaigns,
  campaignTurn,
  castRaidVote,
  commit,
  createCampaign,
  createTestDb,
  factions,
  getRaidBoard,
  lockRaidVote,
  NotFoundError,
  raids,
  raidVotes,
  resolveRaid,
  RuleRefusedError,
  updateRaidPlan,
  type CampaignTurn,
  type TestDbHandle,
} from '#index';

describe('Raid lifecycle', () => {
  let handle: TestDbHandle;
  let campaignId: string;
  let memberId: string;
  let targetId: string;

  const addCampaign = () =>
    createCampaign(handle.db, { authUserId: newId(), displayName: 'GM', name: 'Raid Lair' }, null);

  const addFaction = async (owner: string, tier: number) => {
    const id = newId();
    await handle.db
      .insert(factions)
      .values({ id, campaignId: owner, key: id, name: 'Wardens', shortName: 'Wardens', tier });
    return id;
  };

  const take = async <T>(fn: (turn: CampaignTurn) => Promise<T>) => {
    const { result } = await commit(
      handle.db,
      (ctx) => fn(campaignTurn(ctx, campaignId, { memberId, role: 'gm', displayName: 'GM' })),
      null
    );
    return result;
  };

  const listRaids = () =>
    handle.db
      .select()
      .from(raids)
      .where(eq(raids.campaignId, campaignId))
      .orderBy(asc(raids.createdAt));

  beforeAll(async () => {
    handle = await createTestDb();
  }, 30000);

  afterAll(async () => {
    await handle?.cleanup();
  }, 30000);

  beforeEach(async () => {
    ({ campaignId, memberId } = await addCampaign());
    targetId = await addFaction(campaignId, 4);
  });

  it('computes loot from the real dungeon and target tiers', async () => {
    await handle.db.update(campaigns).set({ dungeonTier: 1 }).where(eq(campaigns.id, campaignId));
    await take((turn) => updateRaidPlan(turn, { targetFactionId: targetId }));
    await take((turn) => resolveRaid(turn, { adventurersTakenOut: 2, goodLootGrabbed: 1 }));

    // +1 at or above tier, +3 tiers above, +1 good loot, +2 adventurers.
    expect(await listRaids()).toMatchObject([{ status: 'resolved', lootDice: 7 }]);
  });

  it('refuses to resolve without a target and leaves nothing behind', async () => {
    await expect(
      take((turn) => resolveRaid(turn, { adventurersTakenOut: 0, goodLootGrabbed: 1 }))
    ).rejects.toMatchObject({ name: 'RuleRefusedError', code: 'raidNeedsTarget' });
    expect(await listRaids()).toEqual([]);
  });

  it('keeps a resolved raid as history and opens the next in the current cycle', async () => {
    await take((turn) => updateRaidPlan(turn, { targetFactionId: targetId }));
    await take((turn) => castRaidVote(turn, { planKey: 'stealth' }));
    await take((turn) => resolveRaid(turn, { adventurersTakenOut: 0, goodLootGrabbed: 0 }));
    expect((await getRaidBoard(handle.db, campaignId))?.votes).toEqual([]);

    await handle.db.update(campaigns).set({ cycleNumber: 5 }).where(eq(campaigns.id, campaignId));
    await take((turn) => updateRaidPlan(turn, { planKey: 'assault' }));

    expect(await listRaids()).toMatchObject([
      { status: 'resolved', cycleNumber: 1, planKey: 'stealth', targetFactionId: targetId },
      { status: 'planning', cycleNumber: 5, planKey: 'assault', targetFactionId: null, setupCompleted: true },
    ]);
  });

  it('opens a single raid when votes and edits arrive together', async () => {
    await Promise.all([
      take((turn) => updateRaidPlan(turn, { goodLootSources: 2 })),
      take((turn) => castRaidVote(turn, { planKey: 'assault' })),
      take((turn) => updateRaidPlan(turn, { goal: 'Steal' })),
    ]);
    expect(await listRaids()).toMatchObject([{ goodLootSources: 2, goal: 'Steal' }]);
  });

  it('refuses to change a locked vote until it is unlocked', async () => {
    await take((turn) => castRaidVote(turn, { targetFactionId: targetId, planKey: 'stealth' }));
    await take((turn) => lockRaidVote(turn, true));
    await expect(
      take((turn) => castRaidVote(turn, { planKey: 'assault' }))
    ).rejects.toBeInstanceOf(RuleRefusedError);

    await take((turn) => lockRaidVote(turn, false));
    await take((turn) => castRaidVote(turn, { targetFactionId: targetId, planKey: 'assault' }));
    const votes = await handle.db.select().from(raidVotes).where(eq(raidVotes.memberId, memberId));
    expect(votes).toMatchObject([{ planKey: 'assault', targetFactionId: targetId, locked: false }]);
  });

  it('treats a faction of another campaign as missing', async () => {
    const other = await addCampaign();
    const foreign = await addFaction(other.campaignId, 2);
    await expect(
      take((turn) => updateRaidPlan(turn, { targetFactionId: foreign }))
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(
      take((turn) => castRaidVote(turn, { targetFactionId: foreign }))
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(await listRaids()).toEqual([]);
  });
});
