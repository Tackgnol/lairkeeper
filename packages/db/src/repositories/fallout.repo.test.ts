import { newId } from '@wo/contracts';
import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  answerCalamityQuestion,
  campaigns,
  campaignTurn,
  commit,
  createCampaign,
  createTestDb,
  falloutRecords,
  getFallout,
  pocketedFallouts,
  pocketFallout,
  recordFalloutOutcome,
  reviewBlowback,
  rollFallout,
  rollFalloutRandomTable,
  type CampaignTurn,
  type TestDbHandle,
} from '#index';

describe('Fallout', () => {
  let handle: TestDbHandle;
  let campaignId: string;
  let memberId: string;

  const take = (fn: (turn: CampaignTurn) => Promise<void>) =>
    commit(
      handle.db,
      (ctx) => fn(campaignTurn(ctx, campaignId, { memberId, role: 'gm', displayName: 'GM' })),
      null
    );
  const rolled: number[] = [];
  const roll = async (pool: number) => {
    rolled.push(pool);
    return { dice: [4], kept: 4, keptIndex: 0, twoSixes: false };
  };
  const answer = (questionKey: string, isNo = true) =>
    take((turn) => answerCalamityQuestion(turn, { questionKey, isNo }));
  const rollKind = (kind: 'calamity' | 'blowback', mode: 'app' | 'table' = 'app') =>
    take((turn) => rollFallout(turn, { kind, mode }, roll));
  const record = (severity: 'major' | 'minor' | 'none') =>
    take((turn) => recordFalloutOutcome(turn, { kind: 'calamity', severity }));
  const pocket = () => take((turn) => pocketFallout(turn, 'calamity'));
  const goToCycle = (cycleNumber: number) =>
    handle.db.update(campaigns).set({ cycleNumber }).where(eq(campaigns.id, campaignId));
  const held = () =>
    handle.db
      .select({ severity: pocketedFallouts.severity, slotIndex: pocketedFallouts.slotIndex })
      .from(pocketedFallouts)
      .where(and(eq(pocketedFallouts.campaignId, campaignId), eq(pocketedFallouts.held, true)));

  beforeAll(async () => {
    handle = await createTestDb();
  }, 30000);

  afterAll(async () => {
    await handle?.cleanup();
  }, 30000);

  beforeEach(async () => {
    ({ campaignId, memberId } = await createCampaign(
      handle.db,
      { authUserId: newId(), displayName: 'GM', name: 'Grumbling Lair' },
      null
    ));
    rolled.length = 0;
  });

  it('starts each cycle fresh and keeps the earlier cycle as history', async () => {
    await answer('growth');
    await rollKind('calamity');
    await record('major');
    await goToCycle(2);
    expect(await getFallout(handle.db, campaignId, true)).toMatchObject({
      calamity: null,
      blowback: null,
    });

    await rollKind('calamity');
    expect(rolled).toEqual([2, 3]);
    await goToCycle(1);
    expect((await getFallout(handle.db, campaignId, true))?.calamity).toMatchObject({
      cycleNumber: 1,
      severity: 'major',
      reviewState: { growth: true },
    });
  });

  it('keeps one record per cycle and every answer when changes arrive together', async () => {
    await Promise.all(['growth', 'hierarchy', 'atmosphere'].map((key) => answer(key)));
    await answer('growth', false);
    const rows = await handle.db
      .select()
      .from(falloutRecords)
      .where(eq(falloutRecords.campaignId, campaignId));
    expect(rows).toMatchObject([
      { pool: 2, reviewState: { growth: false, hierarchy: true, atmosphere: true } },
    ]);
  });

  it('rolls the dice the review calls for, and none at the table', async () => {
    await rollKind('blowback');
    await take((turn) => reviewBlowback(turn, 1));
    await rollKind('blowback');
    await rollKind('blowback', 'table');
    expect(rolled).toEqual([2, 1]);
    expect((await getFallout(handle.db, campaignId, true))?.blowback).toMatchObject({
      pool: 1,
      lastRoll: null,
    });
  });

  it('pockets a recorded outcome once, at its own severity', async () => {
    const nothing = { code: 'falloutNothingToPocket' };
    await expect(pocket()).rejects.toMatchObject(nothing);
    await record('none');
    await expect(pocket()).rejects.toMatchObject(nothing);

    await record('major');
    await Promise.all([pocket(), pocket()]);
    expect(await held()).toEqual([{ severity: 'major', slotIndex: 0 }]);

    await goToCycle(2);
    await record('major');
    await pocket();
    expect(await held()).toHaveLength(2);
  });

  it('refuses to pocket when every slot is taken', async () => {
    await handle.db
      .update(pocketedFallouts)
      .set({ held: true })
      .where(eq(pocketedFallouts.campaignId, campaignId));
    await record('minor');
    await expect(pocket()).rejects.toMatchObject({ code: 'falloutPocketsFull' });
  });

  it('hides the outcome, table entry and pocketing from players', async () => {
    await record('minor');
    await pocket();
    await take((turn) => rollFalloutRandomTable(turn, 'calamity', roll));
    expect((await getFallout(handle.db, campaignId, true))?.calamity).toMatchObject({
      severity: 'minor',
      randomEntry: 4,
      pocketed: true,
    });
    expect(await getFallout(handle.db, campaignId, false)).toMatchObject({
      calamity: { severity: null, randomEntry: null, pocketed: false },
      pocketed: [],
    });
  });
});
