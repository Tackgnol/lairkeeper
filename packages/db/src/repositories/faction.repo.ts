import { newId, type FactionAlignment, type FactionId } from '@wo/contracts';
import { factionRollPool, factionRollTicks, type RollPoolFn } from '@wo/rules';
import { and, asc, desc, eq } from 'drizzle-orm';
import type { Database } from '#client';
import { campaigns, clocks, factions } from '#schema';
import type { CommitContext } from '#tx';

const factionPublicColumns = {
  id: factions.id,
  campaignId: factions.campaignId,
  key: factions.key,
  name: factions.name,
  shortName: factions.shortName,
  alignment: factions.alignment,
  stance: factions.stance,
  tier: factions.tier,
  mapX: factions.mapX,
  mapY: factions.mapY,
  lastRollDice: factions.lastRollDice,
  lastRollKeptIndex: factions.lastRollKeptIndex,
  lastRollTicks: factions.lastRollTicks,
} as const;

const factionGmColumns = {
  ...factionPublicColumns,
  gmNote: factions.gmNote,
} as const;

/** Load all factions and their clocks for the Quiet Valley map screen (WO-066). */
export async function getFactions(db: Database, campaignId: string, includeGmOnly: boolean) {
  const [campaignRow] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId));
  if (!campaignRow) {
    return null;
  }

  const clockWhere = includeGmOnly
    ? eq(clocks.campaignScopeId, campaignId)
    : and(eq(clocks.campaignScopeId, campaignId), eq(clocks.gmOnly, false));

  const [factionRows, clockRows] = await Promise.all([
    includeGmOnly
      ? db
          .select(factionGmColumns)
          .from(factions)
          .where(eq(factions.campaignId, campaignId))
          .orderBy(desc(factions.tier), asc(factions.name))
      : db
          .select(factionPublicColumns)
          .from(factions)
          .where(eq(factions.campaignId, campaignId))
          .orderBy(desc(factions.tier), asc(factions.name))
          .then((rows) => rows.map((row) => ({ ...row, gmNote: '' }))),
    db.select().from(clocks).where(clockWhere),
  ]);

  const clockByFaction = new Map(
    clockRows.filter((c) => c.factionId !== null).map((c) => [c.factionId!, c])
  );

  return {
    campaign: campaignRow,
    factions: factionRows.map((f) => ({
      ...f,
      clock: clockByFaction.get(f.id) ?? null,
    })),
  };
}

export type FactionsScreenData = NonNullable<Awaited<ReturnType<typeof getFactions>>>;

/** Create a new faction with an initial 6-segment faction clock. */
export async function addFaction(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  input: { name: string; alignment: FactionAlignment; tier: number; clockName: string }
): Promise<FactionId> {
  const factionId = newId<FactionId>();
  await commitCtx.tx.insert(factions).values({
    id: factionId,
    campaignId,
    key: input.name.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
    name: input.name,
    shortName: input.name.replace(/^The\s+/i, ''),
    alignment: input.alignment,
    stance: `${input.alignment} faction`,
    tier: input.tier,
    mapX: 50,
    mapY: 50,
    gmNote: '',
  });
  await commitCtx.tx.insert(clocks).values({
    id: newId(),
    campaignScopeId: campaignId,
    name: input.clockName,
    subtitle: `${input.name}, tier ${input.tier}`,
    size: 6,
    filled: 0,
    factionId,
    gmOnly: false,
  });
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'faction.tier_changed',
    visibility: 'all',
    payload: { factionId, tier: input.tier },
  });
  return factionId;
}

/** Roll every campaign faction's tier pool, tick matching faction clocks, and emit faction.rolled events. */
export async function rollAllFactions(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  roll: RollPoolFn
): Promise<void> {
  const [factionRows, clockRows] = await Promise.all([
    commitCtx.tx.select().from(factions).where(eq(factions.campaignId, campaignId)),
    commitCtx.tx.select().from(clocks).where(eq(clocks.campaignScopeId, campaignId)),
  ]);
  const clockByFaction = new Map(
    clockRows.filter((c) => c.factionId !== null).map((c) => [c.factionId!, c])
  );

  const outcomes = await Promise.all(
    factionRows.map(async (fac) => {
      const result = await roll(factionRollPool(fac.tier));
      return { fac, result, ticks: factionRollTicks(result) };
    })
  );

  await Promise.all(
    outcomes.map(async ({ fac, result, ticks }) => {
      const ops: Promise<unknown>[] = [
        commitCtx.tx
          .update(factions)
          .set({
            lastRollDice: result.dice,
            lastRollKeptIndex: result.keptIndex,
            lastRollTicks: ticks,
          })
          .where(eq(factions.id, fac.id)),
      ];
      const clock = clockByFaction.get(fac.id);
      if (clock && ticks > 0) {
        const nextFilled = Math.min(clock.size, clock.filled + ticks);
        ops.push(
          commitCtx.tx.update(clocks).set({ filled: nextFilled }).where(eq(clocks.id, clock.id))
        );
      }
      await Promise.all(ops);
    })
  );

  await Promise.all(
    outcomes.map(({ fac, result, ticks }) =>
      commitCtx.writeEvent(campaignId, actorMemberId, {
        type: 'faction.rolled',
        visibility: 'all',
        payload: {
          factionId: fac.id as FactionId,
          result,
          ticksApplied: ticks,
        },
      })
    )
  );
}
