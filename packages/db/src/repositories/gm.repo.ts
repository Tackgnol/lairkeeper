import { newId, type CharacterId } from '@wo/contracts';
import { and, asc, eq } from 'drizzle-orm';
import type { Database } from '#client';
import {
  campaigns,
  characters,
  clocks,
  compelMarks,
  gmNotes,
  majorInvasions,
  pocketedFallouts,
} from '#schema';
import type { CampaignTurn } from '#tx';
import { activeInCampaign, characterOrder } from '#repositories/character.repo';

async function upsertSessionMark(
  turn: CampaignTurn,
  params: {
    characterId: string | null;
    kind: 'impulse' | 'revelry' | 'reminder';
    key: string;
    marked: boolean;
  }
): Promise<void> {
  const { tx, campaignId } = turn;
  const { sessionNumber } = await turn.lockCampaign();

  const existing = await tx
    .select()
    .from(compelMarks)
    .where(
      and(
        eq(compelMarks.campaignId, campaignId),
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
      campaignId,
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
      .where(activeInCampaign(campaignId))
      .orderBy(...characterOrder),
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
  turn: CampaignTurn,
  input: { characterId: string; kind: 'impulse' | 'revelry'; marked: boolean }
): Promise<void> {
  await turn.lockCampaign();
  await turn.require(characters, input.characterId);
  await upsertSessionMark(turn, {
    characterId: input.characterId,
    kind: input.kind,
    key: `${input.characterId}_${input.kind}`,
    marked: input.marked,
  });
  await turn.emit({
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
  turn: CampaignTurn,
  input: { key: string; marked: boolean }
): Promise<void> {
  await upsertSessionMark(turn, {
    characterId: null,
    kind: 'reminder',
    key: input.key,
    marked: input.marked,
  });
  await turn.emit({
    type: 'gm.note_changed',
    visibility: 'gm',
    payload: { scope: 'reminder', content: `${input.key}:${input.marked}` },
  });
}

/** Toggle a GM-only pocketed fallout slot's held status. */
export async function togglePocketedFallout(
  turn: CampaignTurn,
  input: { slotId: string; held: boolean }
): Promise<void> {
  await turn.lockCampaign();
  const slot = await turn.require(pocketedFallouts, input.slotId);
  await turn.tx
    .update(pocketedFallouts)
    .set({ held: input.held })
    .where(eq(pocketedFallouts.id, slot.id));
  await turn.emit({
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
  turn: CampaignTurn,
  content: string
): Promise<void> {
  await turn.lockCampaign();
  const existing = await turn.tx
    .select()
    .from(gmNotes)
    .where(and(eq(gmNotes.campaignId, turn.campaignId), eq(gmNotes.scope, 'session')));
  if (existing[0]) {
    await turn.tx
      .update(gmNotes)
      .set({ content })
      .where(eq(gmNotes.id, existing[0].id));
  } else {
    await turn.tx.insert(gmNotes).values({
      id: newId(),
      campaignId: turn.campaignId,
      scope: 'session',
      content,
    });
  }
  await turn.emit({
    type: 'gm.note_changed',
    visibility: 'gm',
    payload: { scope: 'session', content },
  });
}

/** Increment the campaign's session counter and log a GM-only session_started note event. */
export async function startNewGmSession(turn: CampaignTurn): Promise<number> {
  const { sessionNumber } = await turn.lockCampaign();
  const nextSession = sessionNumber + 1;
  await turn.tx
    .update(campaigns)
    .set({ sessionNumber: nextSession })
    .where(eq(campaigns.id, turn.campaignId));
  await turn.emit({
    type: 'gm.note_changed',
    visibility: 'gm',
    payload: { scope: 'session_started', content: String(nextSession) },
  });
  return nextSession;
}
