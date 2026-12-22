import { newId } from '@wo/contracts';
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

  const advance = () =>
    commit(
      handle.db,
      (ctx) =>
        advanceCampaignCycleStep(
          campaignTurn(ctx, campaignId, { memberId, role: 'gm', displayName: 'GM' })
        ),
      null
    );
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
  const start = async (step: number, dungeonTier: number) => {
    await handle.db
      .update(campaigns)
      .set({ currentCycleStep: step, dungeonTier })
      .where(eq(campaigns.id, campaignId));
    await handle.db.insert(raids).values({
      id: newId(),
      campaignId,
      cycleNumber: 1,
      kind: 'pillage',
      status: 'resolved',
      succeeded: true,
      tierRaisePending: true,
    });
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
    await advance();
    expect((await getDungeon(handle.db, campaignId))?.campaign.dungeonTier).toBe(3);

    await advance();
    await commit(handle.db, (ctx) => revertCampaignCycleStep(ctx, campaignId, memberId), null);
    await advance();

    const dungeon = await getDungeon(handle.db, campaignId);
    expect(dungeon?.campaign.dungeonTier).toBe(4);
    expect(dungeon?.campaign.lastRecoverySummary.join()).toMatch(/discovery roll/);
    const lairs = dungeon?.rooms.filter((room) => room.roomKey === 'creature_lair');
    expect(lairs).toMatchObject([{ tier: 4, isBuilding: false, y: 660 }]);
    expect(dungeon?.features).toMatchObject([
      { roomId: lairs?.[0]?.id, kind: 'creature', tier: 4, dutyMemberId: memberId },
    ]);
  });

  it('never rises above tier 4', async () => {
    await start(1, 4);
    await advance();
    const dungeon = await getDungeon(handle.db, campaignId);
    expect(dungeon?.campaign.dungeonTier).toBe(4);
    expect(dungeon?.features).toEqual([]);
  });
});
