import { CREATURE_LAIR, newId } from '@wo/contracts';
import type { CyclePosition } from '@wo/rules';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  advanceCampaignCycleStep,
  campaigns,
  campaignTurn,
  characterAbilities,
  characters,
  commit,
  createCampaign,
  createTestDb,
  dungeonFeatures,
  dungeonRooms,
  getDungeon,
  raids,
  revertCampaignCycleStep,
  toggleCharacterSupply,
  type CampaignTurn,
  type TestDbHandle,
} from '#index';
import { pauseBeforeEvent } from '#test-turn';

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

describe('recovery', () => {
  let handle: TestDbHandle;
  let campaignId: string;
  let memberId: string;

  const step = (change: typeof advanceCampaignCycleStep, cycleNumber: number, from: number) =>
    commit(
      handle.db,
      (ctx) =>
        change(campaignTurn(ctx, campaignId, { memberId, role: 'gm', displayName: 'GM' }), {
          cycleNumber,
          step: from,
        }),
      null
    );
  const recover = () => step(advanceCampaignCycleStep, 1, 11);
  const addCharacter = async (values: Partial<typeof characters.$inferInsert>) => {
    const id = newId();
    await handle.db.insert(characters).values({
      id,
      campaignId,
      memberId,
      callingKey: 'brute',
      race: 'Orc',
      name: 'Wicked One',
      stress: 6,
      feral: true,
      bloodied: true,
      shockedAttribute: 'guts',
      supply: [
        { label: 'Rope', used: true },
        { label: 'Bait', used: false },
      ],
      ...values,
    });
    return id;
  };
  const addLair = async (tier: number, isBuilding = false) => {
    const id = newId();
    await handle.db
      .insert(dungeonRooms)
      .values({ ...CREATURE_LAIR, id, campaignId, tier, isBuilding, expendedOncePerCycle: true });
    return id;
  };
  const load = async (id: string) =>
    (await handle.db.select().from(characters).where(eq(characters.id, id)))[0];
  const creatures = async () => (await getDungeon(handle.db, campaignId))?.features ?? [];
  const summary = async () =>
    (await getDungeon(handle.db, campaignId))?.campaign.lastRecoverySummary.join(' ');

  beforeAll(async () => {
    handle = await createTestDb();
  }, 30000);

  afterAll(async () => {
    await handle?.cleanup();
  }, 30000);

  beforeEach(async () => {
    ({ campaignId, memberId } = await createCampaign(
      handle.db,
      { authUserId: newId(), displayName: 'GM', name: 'Resting Lair' },
      null
    ));
    await handle.db
      .update(campaigns)
      .set({ currentCycleStep: 11 })
      .where(eq(campaigns.id, campaignId));
  });

  it('clears conditions and refreshes everything used once per cycle', async () => {
    const id = await addCharacter({
      callingKey: 'shaman',
      callingState: {
        calling: 'shaman',
        magicPaths: [],
        spiritName: 'Mog',
        spiritPowers: [{ name: 'Whisper', usedThisCycle: true }],
      },
    });
    await handle.db.insert(characterAbilities).values({
      id: newId(),
      characterId: id,
      abilityKey: 'bonded',
      name: 'Bonded Spirit',
      effect: 'Helps',
      expended: true,
    });
    await addLair(1);
    await recover();

    expect(await load(id)).toMatchObject({
      stress: 0,
      feral: false,
      bloodied: false,
      shockedAttribute: null,
      supply: [
        { label: 'Rope', used: false },
        { label: 'Bait', used: false },
      ],
      callingState: { spiritName: 'Mog', spiritPowers: [{ name: 'Whisper', usedThisCycle: false }] },
    });
    expect(
      await handle.db.select().from(characterAbilities).where(eq(characterAbilities.characterId, id))
    ).toMatchObject([{ expended: false }]);
    expect((await getDungeon(handle.db, campaignId))?.rooms).toMatchObject([
      { expendedOncePerCycle: false },
    ]);
    expect(await summary()).toContain('1 supply slots refreshed.');
  });

  it('leaves a Braineater their stress and the dead as they were', async () => {
    const vex = await addCharacter({ name: 'Vex', callingKey: 'braineater' });
    const mog = await addCharacter({ name: 'Late Mog', dead: true });
    const asTheyDied = await load(mog);
    await recover();

    expect(await load(vex)).toMatchObject({
      stress: 6,
      feral: true,
      bloodied: false,
      shockedAttribute: null,
      supply: [{ used: false }, { used: false }],
    });
    expect(await summary()).toMatch(/Vex keeps 6 stress until they feast/);
    expect(await load(mog)).toEqual(asTheyDied);
    expect(await summary()).toContain(
      'Stress cleared on 0 wicked ones. Shock and bloodied cleared on 1. 1 supply slots refreshed.'
    );
  });

  it('attracts one creature, to the lowest-tier finished lair that is empty', async () => {
    await addLair(1, true);
    const full = await addLair(1);
    await handle.db.insert(dungeonFeatures).values({
      id: newId(),
      campaignId,
      roomId: full,
      kind: 'creature',
      tier: 1,
      description: 'Old slime',
    });
    await addLair(3);
    const lowest = await addLair(2);
    await recover();

    expect((await creatures()).filter((creature) => creature.description !== 'Old slime')).toMatchObject(
      [{ roomId: lowest, kind: 'creature', tier: 2, dutyMemberId: memberId }]
    );
    expect(await summary()).toMatch(/tier 2 creature moved into Creature Lair/);
  });

  it('still attracts the first creature after stepping back to finish a lair', async () => {
    const lair = await addLair(1, true);
    await recover();
    expect(await creatures()).toEqual([]);
    await step(revertCampaignCycleStep, 2, 0);
    await handle.db.update(dungeonRooms).set({ isBuilding: false }).where(eq(dungeonRooms.id, lair));
    await recover();
    expect(await creatures()).toMatchObject([{ roomId: lair }]);
  });

  it.each([
    { first: 'Recovery', bait: true },
    { first: 'the supply toggle', bait: false },
  ])('keeps Rope refreshed when a supply toggle arrives during it: $first first', async ({ first, bait }) => {
    const id = await addCharacter({});
    const actor = { memberId, role: 'gm', displayName: 'GM' } as const;
    const order = [
      (turn: CampaignTurn) => advanceCampaignCycleStep(turn, { cycleNumber: 1, step: 11 }),
      (turn: CampaignTurn) => toggleCharacterSupply(turn, 1, id),
    ];
    const [early, late] = first === 'Recovery' ? order : order.reverse();
    const pause = pauseBeforeEvent();
    const running = commit(
      handle.db,
      (ctx) => early!(pause.wrap(campaignTurn(ctx, campaignId, actor))),
      null
    );
    await pause.reached;
    const waiting = commit(handle.db, (ctx) => late!(campaignTurn(ctx, campaignId, actor)), null);
    setTimeout(pause.resume, 200);
    await Promise.all([running, waiting]);

    expect((await load(id))?.supply).toEqual([
      { label: 'Rope', used: false },
      { label: 'Bait', used: bait },
    ]);
  });

  it('attracts no second creature when the step is taken back and finished again', async () => {
    await addLair(1);
    await addLair(2);
    await recover();
    await step(revertCampaignCycleStep, 2, 0);
    await recover();
    expect(await creatures()).toHaveLength(1);

    await handle.db
      .update(campaigns)
      .set({ currentCycleStep: 11 })
      .where(eq(campaigns.id, campaignId));
    await step(advanceCampaignCycleStep, 2, 11);
    expect(await creatures()).toHaveLength(2);
  });
});
