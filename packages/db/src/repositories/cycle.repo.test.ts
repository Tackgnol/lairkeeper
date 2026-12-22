import { CREATURE_LAIR, newId } from '@wo/contracts';
import type { CyclePosition } from '@wo/rules';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  advanceCampaignCycleStep,
  campaigns,
  campaignTurn,
  commit,
  createCampaign,
  createTestDb,
  dungeonRooms,
  getDungeon,
  raids,
  revertCampaignCycleStep,
  type TestDbHandle,
} from '#index';

describe('dungeon tier after a pillage', () => {
  let handle: TestDbHandle;
  let campaignId: string;
  let memberId: string;

  const change = (step: typeof advanceCampaignCycleStep, shown: CyclePosition) =>
    commit(
      handle.db,
      (ctx) =>
        step(campaignTurn(ctx, campaignId, { memberId, role: 'gm', displayName: 'GM' }), shown),
      null
    );
  const advance = (step: number) => change(advanceCampaignCycleStep, { cycleNumber: 1, step });
  const addRoom = (y: number) =>
    handle.db.insert(dungeonRooms).values({
      id: newId(),
      campaignId,
      roomKey: 'entrance',
      name: 'Entrance',
      kind: 'Entrance',
      y,
      height: 100,
    });
  const start = async (step: number, dungeonTier: number, pillages = 1) => {
    await handle.db
      .update(campaigns)
      .set({ currentCycleStep: step, dungeonTier })
      .where(eq(campaigns.id, campaignId));
    await handle.db.insert(raids).values(
      Array.from({ length: pillages }, () => ({
        id: newId(),
        campaignId,
        cycleNumber: 1,
        kind: 'pillage' as const,
        status: 'resolved' as const,
        succeeded: true,
        tierRaisePending: true,
      }))
    );
  };

  beforeAll(async () => {
    handle = await createTestDb();
  }, 30000);

  afterAll(async () => {
    await handle?.cleanup();
  }, 30000);

  beforeEach(async () => {
    ({ campaignId, memberId } = await createCampaign(
      handle.db,
      { authUserId: newId(), displayName: 'GM', name: 'Growing Lair' },
      null
    ));
  });

  it('rises on leaving Count Loot, once, with a new creature lair', async () => {
    await start(0, 3);
    await addRoom(500);
    await advance(0);
    expect((await getDungeon(handle.db, campaignId))?.campaign.dungeonTier).toBe(3);

    await advance(1);
    await change(revertCampaignCycleStep, { cycleNumber: 1, step: 2 });
    await advance(1);

    const dungeon = await getDungeon(handle.db, campaignId);
    expect(dungeon?.campaign.dungeonTier).toBe(4);
    expect(dungeon?.campaign.lastRecoverySummary.join()).toMatch(/discovery roll/);
    const lairs = dungeon?.rooms.filter((room) => room.roomKey === CREATURE_LAIR.roomKey);
    expect(lairs).toMatchObject([{ tier: 4, isBuilding: false, y: 660 }]);
    expect(dungeon?.features).toMatchObject([
      { roomId: lairs?.[0]?.id, kind: 'creature', tier: 4, dutyMemberId: memberId },
    ]);
  });

  it('adds a lair and a reminder for every tier gained, up to tier 4', async () => {
    await start(1, 2, 3);
    await advance(1);
    await change(revertCampaignCycleStep, { cycleNumber: 1, step: 2 });
    await advance(1);

    const dungeon = await getDungeon(handle.db, campaignId);
    expect(dungeon?.campaign.dungeonTier).toBe(4);
    expect(dungeon?.rooms.map((room) => room.tier).sort()).toEqual([3, 4]);
    expect(dungeon?.features.map((feature) => feature.tier).sort()).toEqual([3, 4]);
    expect(dungeon?.campaign.lastRecoverySummary).toHaveLength(2);
  });

  it('finishes only the step that was shown when two clicks arrive together', async () => {
    await start(0, 1);
    const results = await Promise.allSettled([advance(0), advance(0)]);
    expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(results.find((result) => result.status === 'rejected')).toMatchObject({
      reason: { code: 'cycleStepStale' },
    });

    const campaign = (await getDungeon(handle.db, campaignId))?.campaign;
    expect(campaign).toMatchObject({ currentCycleStep: 1, dungeonTier: 1 });
    expect(await handle.db.select().from(raids).where(eq(raids.campaignId, campaignId))).toMatchObject(
      [{ tierRaisePending: true }]
    );
  });

  it('never rises above tier 4', async () => {
    await start(1, 4);
    await advance(1);
    const dungeon = await getDungeon(handle.db, campaignId);
    expect(dungeon?.campaign.dungeonTier).toBe(4);
    expect(dungeon?.features).toEqual([]);
  });
});
