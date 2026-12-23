import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { newId, type CalamityQuestionKey, type FalloutKind, type RollMode } from '@wo/contracts';
import { and, eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  advanceCampaignCycleStep,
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
  togglePocketedFallout,
  type CampaignTurn,
  type TestDbHandle,
} from '#index';
import { migrationsFolder } from '#migrate';
import { pauseBeforeEvent } from '#test-turn';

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
  const answer = (questionKey: CalamityQuestionKey, isNo = true) =>
    take((turn) => answerCalamityQuestion(turn, { questionKey, isNo }));
  const rollKind = (kind: FalloutKind, mode: RollMode = 'app') =>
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
    await Promise.all((['growth', 'hierarchy', 'atmosphere'] as const).map((key) => answer(key)));
    await answer('growth', false);
    const rows = await handle.db
      .select()
      .from(falloutRecords)
      .where(eq(falloutRecords.campaignId, campaignId));
    expect(rows).toMatchObject([
      {
        pool: 2,
        reviewState: {
          atmosphere: true,
          growth: false,
          hierarchy: true,
          loot_and_revelry: false,
          worthy_masters: false,
        },
      },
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

  it('takes the next slot when the GM screen is filling the first one', async () => {
    await record('major');
    const [first] = await handle.db
      .select()
      .from(pocketedFallouts)
      .where(
        and(
          eq(pocketedFallouts.campaignId, campaignId),
          eq(pocketedFallouts.kind, 'calamity'),
          eq(pocketedFallouts.severity, 'major'),
          eq(pocketedFallouts.slotIndex, 0)
        )
      );
    const pause = pauseBeforeEvent();
    const toggling = take((turn) =>
      togglePocketedFallout(pause.wrap(turn), { slotId: first!.id, held: true })
    );
    await pause.reached;
    const pocketing = pocket();
    setTimeout(pause.resume, 200);
    await Promise.all([toggling, pocketing]);
    expect((await held()).map((slot) => slot.slotIndex).sort()).toEqual([0, 1]);
  });

  it('upgrades an outcome pocketed this cycle so it cannot take a second slot', async () => {
    const migration = await readFile(path.join(migrationsFolder, '0004_charmander.sql'), 'utf8');
    const backfill = migration
      .split('--> statement-breakpoint')
      .find((statement) => statement.includes('SET "pocketed" = true'));
    const upgrade = async () => {
      await handle.db.update(falloutRecords).set({ pocketed: false });
      await handle.db.execute(sql.raw(backfill!));
      return (await getFallout(handle.db, campaignId, true))?.calamity?.pocketed;
    };
    await record('major');
    await pocket();
    expect(await upgrade()).toBe(true);
    await pocket();
    expect(await held()).toHaveLength(1);

    await handle.db
      .update(campaigns)
      .set({ currentCycleStep: 11 })
      .where(eq(campaigns.id, campaignId));
    await take((turn) => advanceCampaignCycleStep(turn, { cycleNumber: 1, step: 11 }));
    await record('major');
    expect(await upgrade()).toBe(false);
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
