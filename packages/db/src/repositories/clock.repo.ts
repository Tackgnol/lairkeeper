import { newId, type ClockId } from '@wo/contracts';
import { and, eq } from 'drizzle-orm';
import { clocks } from '#schema';
import type { CommitContext } from '#tx';

/** Advance a campaign-scoped clock by 1 segment (wrapping full -> 0) and emit clock.ticked. */
export async function tickCampaignClock(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  clockId: string
): Promise<void> {
  const [clock] = await commitCtx.tx
    .select()
    .from(clocks)
    .where(and(eq(clocks.id, clockId), eq(clocks.campaignScopeId, campaignId)));
  if (!clock) {
    return;
  }
  const nextFilled = clock.filled >= clock.size ? 0 : clock.filled + 1;
  await commitCtx.tx.update(clocks).set({ filled: nextFilled }).where(eq(clocks.id, clock.id));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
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
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  input: { name: string; size: number }
): Promise<ClockId> {
  const clockId = newId<ClockId>();
  await commitCtx.tx.insert(clocks).values({
    id: clockId,
    campaignScopeId: campaignId,
    name: input.name,
    subtitle: 'GM clock',
    size: input.size,
    filled: 0,
    campaignId,
    gmOnly: true,
  });
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'clock.created',
    visibility: 'gm',
    payload: { clockId, name: input.name, size: input.size, gmOnly: true },
  });
  return clockId;
}
