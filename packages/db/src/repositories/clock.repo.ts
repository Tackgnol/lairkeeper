import { newId, type ClockId } from '@wo/contracts';
import { and, eq } from 'drizzle-orm';
import { clocks } from '#schema';
import { NotFoundError, type CampaignTurn } from '#tx';

/** Advance a campaign-scoped clock by 1 segment (wrapping full -> 0) and emit clock.ticked. */
export async function tickCampaignClock(
  turn: CampaignTurn,
  clockId: string
): Promise<void> {
  await turn.lockCampaign();
  const [clock] = await turn.tx
    .select()
    .from(clocks)
    .where(and(eq(clocks.id, clockId), eq(clocks.campaignScopeId, turn.campaignId)));
  if (!clock) {
    throw new NotFoundError('clock not found in campaign');
  }
  const nextFilled = clock.filled >= clock.size ? 0 : clock.filled + 1;
  await turn.tx.update(clocks).set({ filled: nextFilled }).where(eq(clocks.id, clock.id));
  await turn.emit({
    type: 'clock.ticked',
    visibility: clock.gmOnly ? 'gm' : 'all',
    payload: {
      clockId: clock.id as ClockId,
      filled: nextFilled,
      delta: nextFilled === 0 ? -clock.filled : 1,
    },
  });
}

/** Create a GM-only campaign clock and emit clock.created with visibility='gm'. */
export async function createGmClock(
  turn: CampaignTurn,
  input: { name: string; size: number }
): Promise<ClockId> {
  await turn.lockCampaign();
  const clockId = newId<ClockId>();
  await turn.tx.insert(clocks).values({
    id: clockId,
    campaignScopeId: turn.campaignId,
    name: input.name,
    subtitle: 'GM clock',
    size: input.size,
    filled: 0,
    campaignId: turn.campaignId,
    gmOnly: true,
  });
  await turn.emit({
    type: 'clock.created',
    visibility: 'gm',
    payload: { clockId, name: input.name, size: input.size, gmOnly: true },
  });
  return clockId;
}
