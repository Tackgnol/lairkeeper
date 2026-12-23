import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { newId, type DungeonFeatureKind } from '@wo/contracts';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  addAdventurerSlash,
  adventurers,
  campaignTurn,
  commit,
  createCampaign,
  createTestDb,
  dungeonFeatures,
  dungeonRooms,
  dutyRequests,
  endInvasion,
  getDutyRequestDetail,
  getInvasion,
  getPendingDutyForMember,
  gmRollInvasionDuty,
  members,
  moveInvasion,
  NotFoundError,
  playerRollInvasionDuty,
  requestInvasionDuty,
  roomLinks,
  startInvasion,
  type CampaignTurn,
  type TestDbHandle,
  type TurnActor,
} from '#index';
import { migrationsFolder } from '#migrate';

describe('Invasion', () => {
  let handle: TestDbHandle;
  let campaignId: string;
  let gm: TurnActor;
  let owner: TurnActor;
  let entrance: string;
  let hall: string;
  let vault: string;

  const take = async <T>(fn: (turn: CampaignTurn) => Promise<T>, actor = gm) =>
    (await commit(handle.db, (ctx) => fn(campaignTurn(ctx, campaignId, actor)), null)).result;

  const addPlayer = async (displayName: string): Promise<TurnActor> => {
    const id = newId();
    await handle.db
      .insert(members)
      .values({ id, campaignId, authUserId: id, displayName, role: 'player' });
    return { memberId: id, role: 'player', displayName };
  };
  const addRoom = async (roomKey: string, tier: number) => {
    const id = newId();
    await handle.db
      .insert(dungeonRooms)
      .values({ id, campaignId, roomKey, name: roomKey, kind: 'Room', tier });
    return id;
  };
  const addDefense = async (kind: DungeonFeatureKind, tier: number, hasOwner = true) => {
    const id = newId();
    await handle.db.insert(dungeonFeatures).values({
      id,
      campaignId,
      roomId: entrance,
      kind,
      tier,
      description: `${kind} ${tier}`,
      dutyMemberId: hasOwner ? owner.memberId : null,
    });
    return id;
  };

  const rolled: number[] = [];
  const roll = async (pool: number) => {
    rolled.push(pool);
    return { dice: [6], kept: 6, keptIndex: 0, twoSixes: false };
  };
  const ask = (invasionId: string, featureId: string) =>
    take((turn) => requestInvasionDuty(turn, { invasionId, featureId }));
  const gmRoll = (invasionId: string, featureId: string, requestId?: string) =>
    take((turn) => gmRollInvasionDuty(turn, { invasionId, featureId, requestId }, roll));
  const answer = (requestId: string, actor: TurnActor) =>
    take((turn) => playerRollInvasionDuty(turn, { requestId, mode: 'app' }, roll), actor);
  const shown = async (featureId: string, viewer: Pick<TurnActor, 'role' | 'memberId'> = gm) =>
    (await getInvasion(handle.db, campaignId, viewer))?.features.find((f) => f.id === featureId);

  beforeAll(async () => {
    handle = await createTestDb();
  }, 30000);

  afterAll(async () => {
    await handle?.cleanup();
  }, 30000);

  beforeEach(async () => {
    const created = await createCampaign(
      handle.db,
      { authUserId: newId(), displayName: 'GM', name: 'Invaded Lair' },
      null
    );
    campaignId = created.campaignId;
    gm = { memberId: created.memberId, role: 'gm', displayName: 'GM' };
    owner = await addPlayer('Skarra');
    entrance = await addRoom('entrance', 1);
    hall = await addRoom('hall', 3);
    vault = await addRoom('vault', 1);
    await handle.db.insert(roomLinks).values([
      { id: newId(), campaignId, fromRoomId: entrance, toRoomId: hall },
      { id: newId(), campaignId, fromRoomId: vault, toRoomId: hall },
    ]);
    rolled.length = 0;
  });

  it('runs one at a time, even when started twice at once', async () => {
    const starts = await Promise.allSettled([take(startInvasion), take(startInvasion)]);
    expect(starts.map((start) => start.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(starts.find((start) => start.status === 'rejected')).toMatchObject({
      reason: { code: 'invasionUnderway' },
    });
  });

  it('refuses to start in a dungeon with no rooms', async () => {
    await handle.db.delete(dungeonRooms).where(eq(dungeonRooms.campaignId, campaignId));
    await expect(take(startInvasion)).rejects.toMatchObject({ code: 'dungeonHasNoRooms' });
  });

  it('takes a die off every later defense of the same kind until the next invasion', async () => {
    const trap = await addDefense('trap', 2);
    const otherTrap = await addDefense('trap', 3);
    const lock = await addDefense('lock', 2);
    const first = await take(startInvasion);

    await gmRoll(first, trap);
    expect(await shown(otherTrap)).toMatchObject({ pool: 2 });
    expect(await shown(lock)).toMatchObject({ pool: 2 });
    await gmRoll(first, otherTrap);
    await gmRoll(first, lock);
    await gmRoll(first, trap);
    expect(rolled).toEqual([2, 2, 2, 1]);

    await take((turn) => endInvasion(turn, first));
    await take(startInvasion);
    expect(await shown(trap)).toMatchObject({ pool: 2 });
  });

  it('counts a defense as used once its roll is asked for, and asks only once', async () => {
    const trap = await addDefense('trap', 2);
    const otherTrap = await addDefense('trap', 2);
    const invasionId = await take(startInvasion);

    const requestId = await ask(invasionId, trap);
    expect(await ask(invasionId, trap)).toBe(requestId);
    expect(await shown(trap)).toMatchObject({
      pool: 2,
      usedBefore: false,
      waitingRequestId: requestId,
    });
    expect(await shown(otherTrap)).toMatchObject({
      pool: 1,
      usedBefore: true,
      waitingRequestId: null,
    });

    const laterId = await ask(invasionId, otherTrap);
    expect(await getDutyRequestDetail(handle.db, campaignId, laterId, owner)).toMatchObject({
      request: { pool: 1, usedBefore: true },
    });
    await answer(laterId, owner);
    await answer(requestId, owner);
    expect(rolled).toEqual([1, 2]);
  });

  it('lets the GM answer a waiting request by rolling the defense', async () => {
    const trap = await addDefense('trap', 2);
    const invasionId = await take(startInvasion);
    const requestId = await ask(invasionId, trap);
    await gmRoll(invasionId, trap);
    await answer(requestId, owner);

    expect(rolled).toEqual([2]);
    expect(await getPendingDutyForMember(handle.db, campaignId, owner.memberId!)).toBeNull();
  });

  it.each(['owner first', 'GM first', 'both at once'])(
    'rolls a waiting request once when both answer it: %s',
    async (order) => {
      const trap = await addDefense('trap', 2);
      const invasionId = await take(startInvasion);
      const requestId = await ask(invasionId, trap);
      const answers = [
        () => answer(requestId, owner),
        () => gmRoll(invasionId, trap, requestId),
      ];
      if (order === 'both at once') {
        await Promise.all(answers.map((send) => send()));
      } else {
        for (const send of order === 'GM first' ? answers.reverse() : answers) {
          await send();
        }
      }

      const screen = await getInvasion(handle.db, campaignId, gm);
      expect(rolled).toEqual([2]);
      expect(screen?.adventurers.map((adv) => adv.slashes)).toEqual([2, 0]);
      expect(screen?.invasion?.log).toHaveLength(2);

      await gmRoll(invasionId, trap);
      expect(rolled).toEqual([2, 1]);
    }
  );

  it('keeps only the first of several requests an older version left waiting', async () => {
    const trap = await addDefense('trap', 2);
    const invasionId = await take(startInvasion);
    const [first, second] = [newId(), newId()];
    await handle.db.execute(sql`DROP INDEX duty_requests_waiting_uidx`);
    const older = { campaignId, invasionId, featureId: trap, roomId: entrance, memberId: owner.memberId! };
    await handle.db.insert(dutyRequests).values([
      { ...older, id: second, pool: 1, createdAt: new Date(2000) },
      { ...older, id: first, pool: 2, createdAt: new Date(1000) },
    ]);
    const migration = await readFile(path.join(migrationsFolder, '0003_venusaur.sql'), 'utf8');
    for (const statement of migration.split('--> statement-breakpoint')) {
      await handle.db.execute(sql.raw(statement));
    }

    expect(await shown(trap)).toMatchObject({ pool: 2, waitingRequestId: first });
    expect(await getPendingDutyForMember(handle.db, campaignId, owner.memberId!)).toMatchObject({
      id: first,
    });
    await gmRoll(invasionId, trap, second);
    await answer(second, owner);
    expect(rolled).toEqual([]);
    await gmRoll(invasionId, trap, first);
    await answer(first, owner);
    expect(rolled).toEqual([2]);
  });

  it('does not answer a request with another defense', async () => {
    const trap = await addDefense('trap', 2);
    const lock = await addDefense('lock', 2);
    const invasionId = await take(startInvasion);
    const requestId = await ask(invasionId, trap);
    await expect(gmRoll(invasionId, lock, requestId)).rejects.toBeInstanceOf(NotFoundError);
    expect(rolled).toEqual([]);
  });

  it('keeps a waiting request out of the screen of other players and the table', async () => {
    const trap = await addDefense('trap', 2);
    const stranger = await addPlayer('Vex');
    const requestId = await ask(await take(startInvasion), trap);

    expect(await shown(trap, owner)).toMatchObject({ pool: 2, waitingRequestId: requestId });
    for (const viewer of [stranger, { role: 'table', memberId: null } as const]) {
      // Their pool is what the defense would roll next, not the dice fixed in the request.
      expect(await shown(trap, viewer)).toMatchObject({ pool: 1, waitingRequestId: null });
      expect((await getInvasion(handle.db, campaignId, viewer))?.dutyRequests).toEqual([]);
    }
  });

  it('shows and accepts a duty request only for its owner and the GM', async () => {
    const trap = await addDefense('trap', 2);
    const stranger = await addPlayer('Vex');
    const requestId = await ask(await take(startInvasion), trap);

    expect(await getDutyRequestDetail(handle.db, campaignId, requestId, stranger)).toBeNull();
    await expect(answer(requestId, stranger)).rejects.toBeInstanceOf(NotFoundError);
    expect(rolled).toEqual([]);
    expect(await getDutyRequestDetail(handle.db, campaignId, requestId, gm)).not.toBeNull();
    await answer(requestId, gm);
    expect(rolled).toEqual([2]);
  });

  it('refuses to ask for a defense that is nobody’s duty', async () => {
    const trap = await addDefense('trap', 2, false);
    const invasionId = await take(startInvasion);
    await expect(ask(invasionId, trap)).rejects.toMatchObject({ code: 'defenseHasNoOwner' });
  });

  it('moves only through connected rooms', async () => {
    const invasionId = await take(startInvasion);
    const move = (toRoomId: string) => take((turn) => moveInvasion(turn, { invasionId, toRoomId }));

    await expect(move(vault)).rejects.toMatchObject({ code: 'roomNotConnected' });
    await move(hall);
    await move(vault);
    expect((await getInvasion(handle.db, campaignId, gm))?.invasion).toMatchObject({
      currentRoomId: vault,
      visitedRoomIds: [entrance, hall, vault],
    });
  });

  it('heals only adventurers still standing on leaving a tier 3 room', async () => {
    const invasionId = await take(startInvasion);
    await take((turn) => moveInvasion(turn, { invasionId, toRoomId: hall }));
    await handle.db.update(adventurers).set({ slashes: 6 }).where(eq(adventurers.invasionId, invasionId));
    await take((turn) => moveInvasion(turn, { invasionId, toRoomId: vault }));

    const party = (await getInvasion(handle.db, campaignId, gm))?.adventurers;
    expect(party?.map((adv) => [adv.tier, adv.slashes])).toEqual([
      [3, 5],
      [2, 6],
    ]);
  });

  it('closes to every change once it ends, and cancels the waiting request', async () => {
    const trap = await addDefense('trap', 2);
    const lock = await addDefense('lock', 2);
    const invasionId = await take(startInvasion);
    const answeredId = await ask(invasionId, lock);
    await answer(answeredId, owner);
    const requestId = await ask(invasionId, trap);
    await take((turn) => endInvasion(turn, invasionId));
    await take((turn) => endInvasion(turn, invasionId));

    const over = { code: 'invasionOver' };
    await expect(answer(requestId, owner)).rejects.toMatchObject(over);
    await expect(gmRoll(invasionId, trap)).rejects.toMatchObject(over);
    await expect(
      take((turn) => moveInvasion(turn, { invasionId, toRoomId: hall }))
    ).rejects.toMatchObject(over);
    expect(await getPendingDutyForMember(handle.db, campaignId, owner.memberId!)).toBeNull();
    expect(await shown(trap)).toMatchObject({ waitingRequestId: null });
    const status = async (id: string) =>
      (await getDutyRequestDetail(handle.db, campaignId, id, owner))?.request;
    expect(await status(requestId)).toMatchObject({ status: 'cancelled' });
    expect(await status(answeredId)).toMatchObject({ status: 'rolled', result: { kept: 6 } });
  });

  it('cannot be changed from another campaign', async () => {
    const invasionId = await take(startInvasion);
    const [adventurer] = await handle.db
      .select()
      .from(adventurers)
      .where(eq(adventurers.invasionId, invasionId));
    const other = await createCampaign(
      handle.db,
      { authUserId: newId(), displayName: 'GM', name: 'Other Lair' },
      null
    );
    campaignId = other.campaignId;
    await expect(
      take((turn) =>
        addAdventurerSlash(turn, { invasionId, adventurerId: adventurer!.id, delta: 1 })
      )
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
