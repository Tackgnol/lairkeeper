import {
  CALAMITY_QUESTION_KEYS,
  newId,
  ROLL_MODE,
  type CalamityQuestionKey,
  type FalloutKind,
  type FalloutSeverity,
  type FalloutTier,
  type RollMode,
} from '@wo/contracts';
import { falloutPool, type RollPoolFn } from '@wo/rules';
import { and, asc, eq } from 'drizzle-orm';
import type { Database } from '#client';
import { campaigns, falloutRecords, pocketedFallouts, refRulesDocuments } from '#schema';
import { RuleRefusedError, type CampaignTurn } from '#tx';

const falloutPublicColumns = {
  id: falloutRecords.id,
  campaignId: falloutRecords.campaignId,
  cycleNumber: falloutRecords.cycleNumber,
  kind: falloutRecords.kind,
  reviewState: falloutRecords.reviewState,
  pool: falloutRecords.pool,
  lastRoll: falloutRecords.lastRoll,
  createdAt: falloutRecords.createdAt,
} as const;

const falloutGmColumns = {
  ...falloutPublicColumns,
  severity: falloutRecords.severity,
  note: falloutRecords.note,
  randomEntry: falloutRecords.randomEntry,
  pocketed: falloutRecords.pocketed,
} as const;

/** Lock the campaign and load the current cycle's record of one kind, creating it on first use. */
async function openFalloutRecord(turn: CampaignTurn, kind: FalloutKind) {
  const { cycleNumber } = await turn.lockCampaign();
  const { campaignId } = turn;
  const [existing] = await turn.tx
    .select()
    .from(falloutRecords)
    .where(
      and(
        eq(falloutRecords.campaignId, campaignId),
        eq(falloutRecords.cycleNumber, cycleNumber),
        eq(falloutRecords.kind, kind)
      )
    );
  if (existing) {
    return existing;
  }
  const [inserted] = await turn.tx
    .insert(falloutRecords)
    .values({ id: newId(), campaignId, cycleNumber, kind, pool: falloutPool(kind, {}) })
    .returning();
  return inserted!;
}

/** Load the current cycle's Calamity and Blowback for WO-064, excluding GM-only columns at the SQL layer when hidden. */
export async function getFallout(db: Database, campaignId: string, includeGmOnly: boolean) {
  const [campaignRow] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId));
  if (!campaignRow) {
    return null;
  }

  const ofThisCycle = and(
    eq(falloutRecords.campaignId, campaignId),
    eq(falloutRecords.cycleNumber, campaignRow.cycleNumber)
  );
  const [recordRows, pocketRows, rulesRows] = await Promise.all([
    includeGmOnly
      ? db
          .select(falloutGmColumns)
          .from(falloutRecords)
          .where(ofThisCycle)
      : db
          .select(falloutPublicColumns)
          .from(falloutRecords)
          .where(ofThisCycle)
          .then((rows) =>
            rows.map((row) => ({
              ...row,
              severity: null as FalloutSeverity | null,
              note: '',
              randomEntry: null as number | null,
              pocketed: false,
            }))
          ),
    includeGmOnly
      ? db.select().from(pocketedFallouts).where(eq(pocketedFallouts.campaignId, campaignId))
      : Promise.resolve([]),
    db
      .select()
      .from(refRulesDocuments)
      .where(eq(refRulesDocuments.key, 'blowback_calamity')),
  ]);

  return {
    campaign: campaignRow,
    calamity: recordRows.find((r) => r.kind === 'calamity') ?? null,
    blowback: recordRows.find((r) => r.kind === 'blowback') ?? null,
    pocketed: pocketRows,
    rulesDoc: rulesRows[0]?.data ?? null,
  };
}

export type FalloutScreenData = NonNullable<Awaited<ReturnType<typeof getFallout>>>;

/** Save a review of this cycle's fallout, which sets the dice for its roll. */
async function saveReview(
  turn: CampaignTurn,
  record: { id: string; kind: FalloutKind },
  reviewState: Record<string, unknown>
): Promise<void> {
  const pool = falloutPool(record.kind, reviewState);
  await turn.tx
    .update(falloutRecords)
    .set({ pool, reviewState })
    .where(eq(falloutRecords.id, record.id));
  await turn.emit({
    type: 'fallout.reviewed',
    visibility: 'all',
    payload: { kind: record.kind, pool },
  });
}

/** Mark one dungeon logic question as answered "no", or clear that mark. */
export async function answerCalamityQuestion(
  turn: CampaignTurn,
  input: { questionKey: CalamityQuestionKey; isNo: boolean }
): Promise<void> {
  const record = await openFalloutRecord(turn, 'calamity');
  await saveReview(
    turn,
    record,
    Object.fromEntries(
      CALAMITY_QUESTION_KEYS.map((key) => [
        key,
        key === input.questionKey ? input.isNo : record.reviewState[key] === true,
      ])
    )
  );
}

/** Judge how well the raid plan was followed, from 1 (off the rails) to 3 (perfectly). */
export async function reviewBlowback(turn: CampaignTurn, reviewTier: FalloutTier): Promise<void> {
  await saveReview(turn, await openFalloutRecord(turn, 'blowback'), { reviewTier });
}

/** Roll this cycle's calamity or blowback with the dice its review calls for. */
export async function rollFallout(
  turn: CampaignTurn,
  input: { kind: FalloutKind; mode: RollMode },
  roll: RollPoolFn
): Promise<void> {
  const record = await openFalloutRecord(turn, input.kind);
  const pool = falloutPool(input.kind, record.reviewState);
  const result = input.mode === ROLL_MODE.App ? await roll(pool) : null;
  await turn.tx
    .update(falloutRecords)
    .set({ pool, lastRoll: result })
    .where(eq(falloutRecords.id, record.id));
  await turn.emit({
    type: 'roll.made',
    visibility: 'all',
    payload: {
      actorName: 'GM',
      purpose: 'fallout',
      label: input.kind === 'calamity' ? 'Calamity' : 'Blowback',
      pool,
      mode: input.mode,
      result,
    },
  });
}

/** Record how bad this cycle's calamity or blowback is; only the GM sees it. */
export async function recordFalloutOutcome(
  turn: CampaignTurn,
  input: { kind: FalloutKind; severity: FalloutSeverity }
): Promise<void> {
  const record = await openFalloutRecord(turn, input.kind);
  await turn.tx
    .update(falloutRecords)
    .set({ severity: input.severity })
    .where(eq(falloutRecords.id, record.id));
  await turn.emit({
    type: 'fallout.recorded',
    visibility: 'gm',
    payload: { kind: input.kind, severity: input.severity, note: '' },
  });
}

/** Hold this cycle's recorded fallout in the next free GM slot; pocketing it again changes nothing. */
export async function pocketFallout(turn: CampaignTurn, kind: FalloutKind): Promise<void> {
  const { id, severity, pocketed } = await openFalloutRecord(turn, kind);
  if (pocketed) {
    return;
  }
  if (severity === null || severity === 'none') {
    throw new RuleRefusedError('falloutNothingToPocket', 'kind', 'Record what came of it first');
  }
  const [slot] = await turn.tx
    .select()
    .from(pocketedFallouts)
    .where(
      and(
        eq(pocketedFallouts.campaignId, turn.campaignId),
        eq(pocketedFallouts.kind, kind),
        eq(pocketedFallouts.severity, severity),
        eq(pocketedFallouts.held, false)
      )
    )
    .orderBy(asc(pocketedFallouts.slotIndex))
    .limit(1);
  if (!slot) {
    throw new RuleRefusedError('falloutPocketsFull', 'kind', 'Every slot for this fallout is taken');
  }
  await turn.tx
    .update(pocketedFallouts)
    .set({ held: true })
    .where(eq(pocketedFallouts.id, slot.id));
  await turn.tx.update(falloutRecords).set({ pocketed: true }).where(eq(falloutRecords.id, id));
  await turn.emit({
    type: 'fallout.pocketed',
    visibility: 'gm',
    payload: { kind, severity, slotIndex: slot.slotIndex, pocketed: true },
  });
}

/** Roll 1d6 on the GM-only calamity or blowback table and save the entry for this cycle. */
export async function rollFalloutRandomTable(
  turn: CampaignTurn,
  kind: FalloutKind,
  roll: RollPoolFn
): Promise<void> {
  const record = await openFalloutRecord(turn, kind);
  const result = await roll(1);
  await turn.tx
    .update(falloutRecords)
    .set({ randomEntry: result.kept })
    .where(eq(falloutRecords.id, record.id));
  await turn.emit({
    type: 'roll.made',
    visibility: 'gm',
    payload: {
      actorName: 'GM',
      purpose: 'fallout',
      label: `${kind} table d6`,
      pool: 1,
      mode: 'app',
      result,
    },
  });
}
