import { newId, type RaidKind } from '@wo/contracts';
import { asc, eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  campaignEvents,
  campaigns,
  campaignTurn,
  castRaidVote,
  commit,
  createCampaign,
  clocks,
  createTestDb,
  factions,
  getCycle,
  getRaidBoard,
  NotFoundError,
  raids,
  raidVotes,
  resolveRaid,
  rollAllFactions,
  RuleRefusedError,
  unlockRaidVote,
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
    await handle.db
      .update(campaigns)
      .set({ playersVoteOnRaids: true })
      .where(eq(campaigns.id, campaignId));
    targetId = await addFaction(campaignId, 4);
  });

  it('refuses votes while the GM has voting off, without opening a raid', async () => {
    await handle.db
      .update(campaigns)
      .set({ playersVoteOnRaids: false })
      .where(eq(campaigns.id, campaignId));
    for (const vote of [
      (turn: CampaignTurn) => castRaidVote(turn, { planKey: 'stealth' }),
      (turn: CampaignTurn) => castRaidVote(turn, { planKey: 'stealth', locked: true }),
      unlockRaidVote,
    ]) {
      await expect(take(vote)).rejects.toMatchObject({ code: 'raidVotingOff' });
    }
    expect(await listRaids()).toEqual([]);
  });

  it('computes loot from the real dungeon and target tiers', async () => {
    await handle.db.update(campaigns).set({ dungeonTier: 1 }).where(eq(campaigns.id, campaignId));
    await take((turn) => updateRaidPlan(turn, { targetFactionId: targetId }));
    await take((turn) => resolveRaid(turn, { adventurersTakenOut: 2, goodLootGrabbed: 1, succeeded: true }));

    // +1 at or above tier, +3 tiers above, +1 good loot, +2 adventurers.
    expect(await listRaids()).toMatchObject([{ status: 'resolved', lootDice: 7 }]);
  });

  it('refuses to resolve without a target and leaves nothing behind', async () => {
    await expect(
      take((turn) => resolveRaid(turn, { adventurersTakenOut: 0, goodLootGrabbed: 1, succeeded: true }))
    ).rejects.toMatchObject({ name: 'RuleRefusedError', code: 'raidNeedsTarget' });
    expect(await listRaids()).toEqual([]);
  });

  it('keeps a resolved raid as history and opens the next in the current cycle', async () => {
    await take((turn) => updateRaidPlan(turn, { targetFactionId: targetId }));
    await take((turn) => castRaidVote(turn, { planKey: 'stealth' }));
    await take((turn) => resolveRaid(turn, { adventurersTakenOut: 0, goodLootGrabbed: 0, succeeded: true }));
    expect(await getRaidBoard(handle.db, campaignId)).toMatchObject({
      openRaid: null,
      votes: [],
    });

    await handle.db.update(campaigns).set({ cycleNumber: 5 }).where(eq(campaigns.id, campaignId));
    await take((turn) => updateRaidPlan(turn, { planKey: 'assault' }));

    expect(await listRaids()).toMatchObject([
      { status: 'resolved', cycleNumber: 1, planKey: 'stealth', targetFactionId: targetId },
      { status: 'planning', cycleNumber: 5, planKey: 'assault', targetFactionId: null },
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
    await take((turn) =>
      castRaidVote(turn, { targetFactionId: targetId, planKey: 'stealth', locked: true })
    );
    for (const locked of [false, true]) {
      await expect(
        take((turn) => castRaidVote(turn, { planKey: 'assault', locked }))
      ).rejects.toBeInstanceOf(RuleRefusedError);
    }

    await take(unlockRaidVote);
    await take((turn) => castRaidVote(turn, { targetFactionId: targetId, planKey: 'assault' }));
    const votes = await handle.db.select().from(raidVotes).where(eq(raidVotes.memberId, memberId));
    expect(votes).toMatchObject([{ planKey: 'assault', targetFactionId: targetId, locked: false }]);
  });

  it('saves the choices when locking is the first interaction, and refuses an empty vote', async () => {
    await expect(take((turn) => castRaidVote(turn, { locked: true }))).rejects.toMatchObject({
      code: 'raidVoteEmpty',
    });
    expect(await listRaids()).toEqual([]);

    await take((turn) =>
      castRaidVote(turn, { targetFactionId: targetId, planKey: 'stealth', locked: true })
    );
    expect((await getRaidBoard(handle.db, campaignId))?.votes).toMatchObject([
      { targetFactionId: targetId, planKey: 'stealth', locked: true },
    ]);
  });

  it('records loot totals above 12 in both the raid and its event', async () => {
    await handle.db.update(campaigns).set({ dungeonTier: 1 }).where(eq(campaigns.id, campaignId));
    await take((turn) => updateRaidPlan(turn, { targetFactionId: targetId }));
    await take((turn) => resolveRaid(turn, { adventurersTakenOut: 5, goodLootGrabbed: 4, succeeded: true }));

    expect(await listRaids()).toMatchObject([{ status: 'resolved', lootDice: 13 }]);
    const events = await handle.db
      .select()
      .from(campaignEvents)
      .where(eq(campaignEvents.campaignId, campaignId));
    expect(events.find((e) => e.type === 'raid.resolved')?.payload).toMatchObject({ lootDice: 13 });
  });

  it('refuses to set out without a target', async () => {
    await expect(take((turn) => updateRaidPlan(turn, { status: 'active' }))).rejects.toMatchObject({
      code: 'raidNeedsTarget',
    });
    expect(await listRaids()).toEqual([]);
  });

  describe('setup and pillage', () => {
    const run = async (kind: RaidKind, succeeded: boolean) => {
      await take((turn) => updateRaidPlan(turn, { kind, targetFactionId: targetId }));
      await take((turn) =>
        resolveRaid(turn, { adventurersTakenOut: 0, goodLootGrabbed: 0, succeeded })
      );
    };
    const setupReady = async () => (await getRaidBoard(handle.db, campaignId))?.setupReady;
    const targetTier = async () =>
      (await handle.db.select().from(factions).where(eq(factions.id, targetId)))[0]?.tier;

    it.each([
      ['an ordinary raid', 'ordinary', true],
      ['a failed setup raid', 'setup', false],
    ] as const)('refuses a pillage after %s', async (_label, kind, succeeded) => {
      await run(kind, succeeded);
      expect(await setupReady()).toBe(false);
      await expect(run('pillage', true)).rejects.toMatchObject({ code: 'pillageNeedsSetup' });
    });

    it('drops the target a tier and leaves the dungeon tier for Count Loot', async () => {
      await run('setup', true);
      expect(await setupReady()).toBe(true);
      expect(await targetTier()).toBe(4);

      await run('pillage', true);
      expect(await targetTier()).toBe(3);
      expect(await setupReady()).toBe(false);
      expect((await listRaids()).at(-1)).toMatchObject({ kind: 'pillage', tierRaisePending: true });
      expect((await getRaidBoard(handle.db, campaignId))?.campaign.dungeonTier).toBe(0);
    });

    it('uses up the setup raid even when the pillage fails', async () => {
      await run('setup', true);
      await run('pillage', false);
      expect(await targetTier()).toBe(4);
      expect((await listRaids()).at(-1)).toMatchObject({ tierRaisePending: false });
      await expect(run('pillage', true)).rejects.toMatchObject({ code: 'pillageNeedsSetup' });
    });

    it('locks the kind once the raid has set out, so a failed pillage still uses up the setup', async () => {
      await run('setup', true);
      await take((turn) =>
        updateRaidPlan(turn, { kind: 'pillage', targetFactionId: targetId, status: 'active' })
      );
      await expect(
        take((turn) => updateRaidPlan(turn, { kind: 'ordinary' }))
      ).rejects.toMatchObject({ code: 'raidAlreadySetOut' });
      const tooLow = await addFaction(campaignId, 0);
      await expect(
        take((turn) => updateRaidPlan(turn, { targetFactionId: tooLow }))
      ).rejects.toMatchObject({ code: 'pillageNeedsHigherTier' });

      await take((turn) =>
        resolveRaid(turn, { adventurersTakenOut: 0, goodLootGrabbed: 0, succeeded: false })
      );
      expect(await setupReady()).toBe(false);
    });

    it('can still resolve a pillage that set out before the dungeon tier caught up', async () => {
      await run('setup', true);
      await take((turn) =>
        updateRaidPlan(turn, { kind: 'pillage', targetFactionId: targetId, status: 'active' })
      );
      await handle.db.update(campaigns).set({ dungeonTier: 4 }).where(eq(campaigns.id, campaignId));
      await take((turn) =>
        resolveRaid(turn, { adventurersTakenOut: 0, goodLootGrabbed: 0, succeeded: true })
      );
      expect(await targetTier()).toBe(3);
    });

    it('shows the lowered tier on the faction clock of the Cycle screen', async () => {
      await handle.db.insert(clocks).values({
        id: newId(),
        campaignScopeId: campaignId,
        name: 'Purge',
        subtitle: 'Wardens, tier 4',
        factionId: targetId,
      });
      await run('setup', true);
      await run('pillage', true);
      expect((await getCycle(handle.db, campaignId, true))?.clocks).toMatchObject([
        { name: 'Purge', subtitle: 'Wardens, tier 3' },
      ]);
    });

    it('does not deadlock with a faction roll that is still writing its events', async () => {
      await run('setup', true);
      await take((turn) => updateRaidPlan(turn, { kind: 'pillage', targetFactionId: targetId }));
      let rolled = () => {};
      const factionsUpdated = new Promise<void>((resolve) => (rolled = resolve));
      const rolling = take((turn) =>
        rollAllFactions(
          {
            ...turn,
            emit: async (event) => {
              rolled();
              await new Promise((resolve) => setTimeout(resolve, 300));
              return turn.emit(event);
            },
          },
          async () => ({ dice: [5], kept: 5, keptIndex: 0, twoSixes: false })
        )
      );
      await factionsUpdated;
      await Promise.all([
        rolling,
        take((turn) =>
          resolveRaid(turn, { adventurersTakenOut: 0, goodLootGrabbed: 0, succeeded: true })
        ),
      ]);
      expect(await targetTier()).toBe(3);
    });

    it('refuses to set out on or resolve a pillage at or below the dungeon tier', async () => {
      await run('setup', true);
      await handle.db.update(campaigns).set({ dungeonTier: 4 }).where(eq(campaigns.id, campaignId));
      await take((turn) => updateRaidPlan(turn, { kind: 'pillage', targetFactionId: targetId }));
      for (const attempt of [
        (turn: CampaignTurn) => updateRaidPlan(turn, { status: 'active' }),
        (turn: CampaignTurn) =>
          resolveRaid(turn, { adventurersTakenOut: 0, goodLootGrabbed: 0, succeeded: true }),
      ]) {
        await expect(take(attempt)).rejects.toMatchObject({ code: 'pillageNeedsHigherTier' });
      }
    });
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
