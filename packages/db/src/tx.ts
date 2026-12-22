import {
  campaignEventSchema,
  newId,
  type CampaignEvent,
  type EventId,
  type RealtimeMessage,
  type RefusalCode,
  type Role,
} from '@wo/contracts';
import { and, eq, getTableName, sql } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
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

/** A row the turn needs is missing or belongs to another campaign; surfaces as a 404. */
export class NotFoundError extends Error {
  override readonly name = 'NotFoundError';
}

/** A well-formed request the game rules refuse; `code` is the translation key suffix the client shows. */
export class RuleRefusedError extends Error {
  override readonly name = 'RuleRefusedError';

  constructor(
    readonly code: RefusalCode,
    readonly field: string,
    message: string
  ) {
    super(message);
  }
}

export interface TurnActor {
  memberId: string | null;
  role: Role;
  displayName: string;
}

type CampaignOwnedTable = PgTable & { id: PgColumn; campaignId: PgColumn };

/** One actor's mutation inside one campaign: every lookup and event is already scoped to it. */
export interface CampaignTurn {
  tx: DbTransaction;
  campaignId: string;
  actor: TurnActor;
  /** Load a row of this campaign by id, or throw NotFoundError. */
  require: <T extends CampaignOwnedTable>(table: T, id: string) => Promise<T['$inferSelect']>;
  /** Load the campaign row and hold its lock, serialising turns that depend on campaign state. */
  lockCampaign: () => Promise<typeof campaigns.$inferSelect>;
  emit: (event: CampaignEvent) => Promise<CommittedEventRecord>;
}

/** Bind a commit() context to one campaign and actor. */
export function campaignTurn(
  { tx, writeEvent: write }: CommitContext,
  campaignId: string,
  actor: TurnActor
): CampaignTurn {
  return {
    tx,
    campaignId,
    actor,
    require: async (table, id) => {
      const [row] = await tx
        .select()
        .from(table as PgTable)
        .where(and(eq(table.id, id), eq(table.campaignId, campaignId)));
      if (!row) {
        throw new NotFoundError(`${getTableName(table)} row not found in campaign`);
      }
      return row;
    },
    lockCampaign: async () => {
      const [row] = await tx
        .select()
        .from(campaigns)
        .where(eq(campaigns.id, campaignId))
        .for('update');
      if (!row) {
        throw new NotFoundError('campaign not found');
      }
      return row;
    },
    emit: (event) => write(campaignId, actor.memberId, event),
  };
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
