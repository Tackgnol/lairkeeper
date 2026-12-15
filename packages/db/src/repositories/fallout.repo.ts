import { newId } from '@wo/contracts';
import { calamityDiceForReview, type RollPoolFn } from '@wo/rules';
import { and, desc, eq } from 'drizzle-orm';
import type { Database, DbTransaction } from '#client';
import { campaigns, falloutRecords, pocketedFallouts, refRulesDocuments } from '#schema';
import type { CommitContext } from '#tx';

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
} as const;

async function ensureFalloutRecord(
  tx: DbTransaction,
  campaignId: string,
  kind: 'calamity' | 'blowback'
) {
  const rows = await tx
    .select()
    .from(falloutRecords)
    .where(and(eq(falloutRecords.campaignId, campaignId), eq(falloutRecords.kind, kind)))
    .orderBy(desc(falloutRecords.createdAt));
  if (rows[0]) {
    return rows[0];
  }
  const [inserted] = await tx
    .insert(falloutRecords)
    .values({
      id: newId(),
      campaignId,
      cycleNumber: 1,
      kind,
      pool: 2,
      reviewState: kind === 'blowback' ? { reviewTier: 2 } : {},
    })
    .returning();
  return inserted!;
}

/** Load Calamity and Blowback state for WO-064, excluding GM-only columns at the SQL layer when hidden. */
export async function getFallout(db: Database, campaignId: string, includeGmOnly: boolean) {
  const [campaignRow] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId));
  if (!campaignRow) {
    return null;
  }

  const [recordRows, pocketRows, rulesRows] = await Promise.all([
    includeGmOnly
      ? db
          .select(falloutGmColumns)
          .from(falloutRecords)
          .where(eq(falloutRecords.campaignId, campaignId))
          .orderBy(desc(falloutRecords.createdAt))
      : db
          .select(falloutPublicColumns)
          .from(falloutRecords)
          .where(eq(falloutRecords.campaignId, campaignId))
          .orderBy(desc(falloutRecords.createdAt))
          .then((rows) =>
            rows.map((row) => ({
              ...row,
              severity: null as 'none' | 'minor' | 'major' | null,
              note: '',
              randomEntry: null as number | null,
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

  const latestCalamity = recordRows.find((r) => r.kind === 'calamity') ?? null;
  const latestBlowback = recordRows.find((r) => r.kind === 'blowback') ?? null;

  return {
    campaign: campaignRow,
    calamity: latestCalamity,
    blowback: latestBlowback,
    pocketed: pocketRows,
    rulesDoc: rulesRows[0]?.data ?? null,
  };
}

export type FalloutScreenData = NonNullable<Awaited<ReturnType<typeof getFallout>>>;

/** Update dungeon logic review answers or blowback plan tier and emit fallout.reviewed. */
export async function saveFalloutReview(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  input: {
    kind: 'calamity' | 'blowback';
    answers?: Record<string, boolean>;
    reviewTier?: number;
  }
): Promise<void> {
  const record = await ensureFalloutRecord(commitCtx.tx, campaignId, input.kind);
  let pool = 2;
  let reviewState: Record<string, unknown> = record.reviewState;

  if (input.kind === 'calamity' && input.answers) {
    const noCount = Object.values(input.answers).filter(Boolean).length;
    pool = calamityDiceForReview(noCount);
    reviewState = input.answers;
  } else if (input.kind === 'blowback' && input.reviewTier) {
    pool = input.reviewTier;
    reviewState = { reviewTier: input.reviewTier };
  }

  await commitCtx.tx
    .update(falloutRecords)
    .set({ pool, reviewState })
    .where(eq(falloutRecords.id, record.id));

  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'fallout.reviewed',
    visibility: 'all',
    payload: { kind: input.kind, pool },
  });
}

/** Roll calamity or blowback dice and emit roll.made. */
export async function rollFallout(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  input: { kind: 'calamity' | 'blowback'; pool: number; mode: 'app' | 'table' },
  roll: RollPoolFn
): Promise<void> {
  const record = await ensureFalloutRecord(commitCtx.tx, campaignId, input.kind);
  const result = input.mode === 'app' ? await roll(input.pool) : null;
  await commitCtx.tx
    .update(falloutRecords)
    .set({ pool: input.pool, lastRoll: result })
    .where(eq(falloutRecords.id, record.id));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'roll.made',
    visibility: 'all',
    payload: {
      actorName: 'GM',
      purpose: 'fallout',
      label: input.kind === 'calamity' ? 'Calamity' : 'Blowback',
      pool: input.pool,
      mode: input.mode,
      result,
    },
  });
}

/** Record GM-only fallout severity outcome and emit fallout.recorded. */
export async function recordFalloutOutcome(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  input: { kind: 'calamity' | 'blowback'; severity: 'major' | 'minor' | 'none' }
): Promise<void> {
  const record = await ensureFalloutRecord(commitCtx.tx, campaignId, input.kind);
  await commitCtx.tx
    .update(falloutRecords)
    .set({ severity: input.severity })
    .where(eq(falloutRecords.id, record.id));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'fallout.recorded',
    visibility: 'gm',
    payload: { kind: input.kind, severity: input.severity, note: '' },
  });
}

/** Pocket one calamity or blowback fallout into the next open GM slot. */
export async function pocketFallout(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  input: { kind: 'calamity' | 'blowback'; severity: 'major' | 'minor' }
): Promise<void> {
  const slots = await commitCtx.tx
    .select()
    .from(pocketedFallouts)
    .where(
      and(
        eq(pocketedFallouts.campaignId, campaignId),
        eq(pocketedFallouts.kind, input.kind),
        eq(pocketedFallouts.severity, input.severity)
      )
    );
  const openSlot = slots.find((s) => !s.held);
  if (openSlot) {
    await commitCtx.tx
      .update(pocketedFallouts)
      .set({ held: true })
      .where(eq(pocketedFallouts.id, openSlot.id));
    await commitCtx.writeEvent(campaignId, actorMemberId, {
      type: 'fallout.pocketed',
      visibility: 'gm',
      payload: {
        kind: input.kind,
        severity: input.severity,
        slotIndex: openSlot.slotIndex,
        pocketed: true,
      },
    });
  }
}

/** Roll 1d6 on the GM-only calamity/blowback random table and save the entry. */
export async function rollFalloutRandomTable(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  kind: 'calamity' | 'blowback',
  roll: RollPoolFn
): Promise<void> {
  const record = await ensureFalloutRecord(commitCtx.tx, campaignId, kind);
  const result = await roll(1);
  await commitCtx.tx
    .update(falloutRecords)
    .set({ randomEntry: result.kept })
    .where(eq(falloutRecords.id, record.id));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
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
