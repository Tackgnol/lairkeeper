import {
  campaignEventSchema,
  newId,
  type CampaignEvent,
  type EventId,
  type RealtimeMessage,
} from '@wo/contracts';
import { eq, sql } from 'drizzle-orm';
import type { Database, DbTransaction } from '#client';
import { campaignEvents, campaigns } from '#schema';

export interface CommittedEventRecord {
  id: EventId;
  campaignId: string;
  seq: number;
  actorMemberId: string | null;
  type: CampaignEvent['type'];
  visibility: CampaignEvent['visibility'];
  payload: Record<string, unknown>;
}

export type EventPublisher = (campaignId: string, message: RealtimeMessage) => void;

let registeredPublisher: EventPublisher | null = null;

/** Register the process-wide realtime bus publisher invoked after commit() succeeds. */
export function setEventPublisher(publisher: EventPublisher | null): void {
  registeredPublisher = publisher;
}

export interface CommitContext {
  tx: DbTransaction;
  writeEvent: (
    campaignId: string,
    actorMemberId: string | null,
    event: CampaignEvent
  ) => Promise<CommittedEventRecord>;
}

/** Lock the campaign row FOR UPDATE, increment seq gap-free, and insert one campaign_event row. */
export async function writeEvent(
  tx: DbTransaction,
  campaignId: string,
  actorMemberId: string | null,
  event: CampaignEvent
): Promise<CommittedEventRecord> {
  const parsed = campaignEventSchema.parse(event);
  const locked = await tx
    .select({ seq: campaigns.seq })
    .from(campaigns)
    .where(eq(campaigns.id, campaignId))
    .for('update');

  const row = locked[0];
  if (!row) {
    throw new Error(`Campaign not found: ${campaignId}`);
  }

  const nextSeq = Number(row.seq) + 1;
  await tx
    .update(campaigns)
    .set({ seq: nextSeq, updatedAt: sql`NOW()` })
    .where(eq(campaigns.id, campaignId));

  const id = newId<EventId>();
  const payload = parsed.payload as Record<string, unknown>;

  await tx.insert(campaignEvents).values({
    id,
    campaignId,
    seq: nextSeq,
    actorMemberId,
    type: parsed.type,
    payload,
    visibility: parsed.visibility,
  });

  return {
    id,
    campaignId,
    seq: nextSeq,
    actorMemberId,
    type: parsed.type,
    visibility: parsed.visibility,
    payload,
  };
}

/** Unit of Work: execute a mutation inside a DB transaction and publish all events only after commit. */
export async function commit<T>(
  db: Database,
  fn: (ctx: CommitContext) => Promise<T>,
  publisher: EventPublisher | null = registeredPublisher
): Promise<{ result: T; events: CommittedEventRecord[] }> {
  const collected: CommittedEventRecord[] = [];

  const result = await db.transaction(async (tx) => {
    const ctx: CommitContext = {
      tx,
      writeEvent: async (campaignId, actorMemberId, event) => {
        const record = await writeEvent(tx, campaignId, actorMemberId, event);
        collected.push(record);
        return record;
      },
    };
    return await fn(ctx);
  });

  if (publisher) {
    for (const record of collected) {
      publisher(record.campaignId, {
        seq: record.seq,
        type: record.type,
        visibility: record.visibility,
      });
    }
  }

  return { result, events: collected };
}
