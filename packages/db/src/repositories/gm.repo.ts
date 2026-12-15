import { newId, type CharacterId } from '@wo/contracts';
import { and, asc, eq } from 'drizzle-orm';
import type { Database, DbTransaction } from '#client';
import {
  campaigns,
  characters,
  clocks,
  compelMarks,
  gmNotes,
  majorInvasions,
  pocketedFallouts,
} from '#schema';
import type { CommitContext } from '#tx';

async function upsertSessionMark(
  tx: DbTransaction,
  params: {
    campaignId: string;
    characterId: string | null;
    kind: 'impulse' | 'revelry' | 'reminder';
    key: string;
    marked: boolean;
  }
): Promise<void> {
  const [camp] = await tx
    .select({ sessionNumber: campaigns.sessionNumber })
    .from(campaigns)
    .where(eq(campaigns.id, params.campaignId));
  const sessionNumber = camp?.sessionNumber ?? 1;

  const existing = await tx
    .select()
    .from(compelMarks)
    .where(
      and(
        eq(compelMarks.campaignId, params.campaignId),
        eq(compelMarks.sessionNumber, sessionNumber),
        eq(compelMarks.key, params.key)
      )
    );
  if (existing[0]) {
    await tx
      .update(compelMarks)
      .set({ marked: params.marked })
      .where(eq(compelMarks.id, existing[0].id));
  } else {
    await tx.insert(compelMarks).values({
      id: newId(),
      campaignId: params.campaignId,
      sessionNumber,
      characterId: params.characterId,
      kind: params.kind,
      key: params.key,
      marked: params.marked,
    });
  }
}

/** Load all GM-only screen data: compels, reminders, pocketed fallout, GM clocks, notes, invasions (WO-067). */
export async function getGmScreen(db: Database, campaignId: string) {
  const [campaignRow] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId));
  if (!campaignRow) {
    return null;
  }

  const [charRows, markRows, pocketRows, clockRows, noteRows, majorRows] = await Promise.all([
    db
      .select()
      .from(characters)
      .where(eq(characters.campaignId, campaignId))
      .orderBy(asc(characters.createdAt)),
    db
      .select()
      .from(compelMarks)
      .where(
        and(
          eq(compelMarks.campaignId, campaignId),
          eq(compelMarks.sessionNumber, campaignRow.sessionNumber)
        )
      ),
    db
      .select()
      .from(pocketedFallouts)
      .where(eq(pocketedFallouts.campaignId, campaignId))
      .orderBy(
        asc(pocketedFallouts.kind),
        asc(pocketedFallouts.severity),
        asc(pocketedFallouts.slotIndex)
      ),
    db
      .select()
      .from(clocks)
      .where(and(eq(clocks.campaignScopeId, campaignId), eq(clocks.gmOnly, true))),
    db.select().from(gmNotes).where(eq(gmNotes.campaignId, campaignId)),
    db
      .select()
      .from(majorInvasions)
      .where(eq(majorInvasions.campaignId, campaignId))
      .orderBy(asc(majorInvasions.position)),
  ]);

  return {
    campaign: campaignRow,
    characters: charRows,
    compelMarks: markRows,
    pocketed: pocketRows,
    gmClocks: clockRows,
    notes: noteRows,
    majorInvasions: majorRows,
  };
}

export type GmScreenData = NonNullable<Awaited<ReturnType<typeof getGmScreen>>>;

/** Mark or unmark a character's impulse or revelry compel for the current session. */
export async function markGmCompel(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  input: { characterId: string; kind: 'impulse' | 'revelry'; marked: boolean }
): Promise<void> {
  await upsertSessionMark(commitCtx.tx, {
    campaignId,
    characterId: input.characterId,
    kind: input.kind,
    key: `${input.characterId}_${input.kind}`,
    marked: input.marked,
  });
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'gm.compel_marked',
    visibility: 'gm',
    payload: {
      characterId: input.characterId as CharacterId,
      kind: input.kind,
      marked: input.marked,
    },
  });
}

/** Mark or unmark a GM session reminder checkbox for the current session. */
export async function markGmReminder(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  input: { key: string; marked: boolean }
): Promise<void> {
  await upsertSessionMark(commitCtx.tx, {
    campaignId,
    characterId: null,
    kind: 'reminder',
    key: input.key,
    marked: input.marked,
  });
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'gm.note_changed',
    visibility: 'gm',
    payload: { scope: 'reminder', content: `${input.key}:${input.marked}` },
  });
}

/** Toggle a GM-only pocketed fallout slot's held status. */
export async function togglePocketedFallout(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  input: { slotId: string; held: boolean }
): Promise<void> {
  const [slot] = await commitCtx.tx
    .select()
    .from(pocketedFallouts)
    .where(and(eq(pocketedFallouts.id, input.slotId), eq(pocketedFallouts.campaignId, campaignId)));
  if (!slot) {
    return;
  }
  await commitCtx.tx
    .update(pocketedFallouts)
    .set({ held: input.held })
    .where(eq(pocketedFallouts.id, slot.id));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'fallout.pocketed',
    visibility: 'gm',
    payload: {
      kind: slot.kind,
      severity: slot.severity,
      slotIndex: slot.slotIndex,
      pocketed: input.held,
    },
  });
}

/** Upsert the GM's session scratchpad note. */
export async function saveGmSessionNote(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  content: string
): Promise<void> {
  const existing = await commitCtx.tx
    .select()
    .from(gmNotes)
    .where(and(eq(gmNotes.campaignId, campaignId), eq(gmNotes.scope, 'session')));
  if (existing[0]) {
    await commitCtx.tx
      .update(gmNotes)
      .set({ content })
      .where(eq(gmNotes.id, existing[0].id));
  } else {
    await commitCtx.tx.insert(gmNotes).values({
      id: newId(),
      campaignId,
      scope: 'session',
      content,
    });
  }
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'gm.note_changed',
    visibility: 'gm',
    payload: { scope: 'session', content },
  });
}

/** Increment the campaign's session counter and log a GM-only session_started note event. */
export async function startNewGmSession(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null
): Promise<number> {
  const [camp] = await commitCtx.tx
    .select({ sessionNumber: campaigns.sessionNumber })
    .from(campaigns)
    .where(eq(campaigns.id, campaignId));
  const nextSession = (camp?.sessionNumber ?? 1) + 1;
  await commitCtx.tx
    .update(campaigns)
    .set({ sessionNumber: nextSession })
    .where(eq(campaigns.id, campaignId));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'gm.note_changed',
    visibility: 'gm',
    payload: { scope: 'session_started', content: String(nextSession) },
  });
  return nextSession;
}
