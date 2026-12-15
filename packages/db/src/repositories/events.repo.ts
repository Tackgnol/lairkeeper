import { and, asc, eq, gt } from 'drizzle-orm';
import type { Database } from '#client';
import { campaignEvents } from '#schema';

const replayEventColumns = {
  id: campaignEvents.id,
  seq: campaignEvents.seq,
  type: campaignEvents.type,
  visibility: campaignEvents.visibility,
  payload: campaignEvents.payload,
  createdAt: campaignEvents.createdAt,
} as const;

/** Fetch missed campaign events after a given seq for SSE Last-Event-ID replay (WO-041). */
export async function getEventsAfterSeq(
  db: Database,
  campaignId: string,
  afterSeq: number,
  includeGmOnly: boolean
) {
  const whereClause = includeGmOnly
    ? and(eq(campaignEvents.campaignId, campaignId), gt(campaignEvents.seq, afterSeq))
    : and(
        eq(campaignEvents.campaignId, campaignId),
        gt(campaignEvents.seq, afterSeq),
        eq(campaignEvents.visibility, 'all')
      );

  return db
    .select(replayEventColumns)
    .from(campaignEvents)
    .where(whereClause)
    .orderBy(asc(campaignEvents.seq));
}

export type ReplayCampaignEvent = Awaited<ReturnType<typeof getEventsAfterSeq>>[number];
