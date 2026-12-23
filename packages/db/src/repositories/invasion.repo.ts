import {
  DUTY_REQUEST_STATUS,
  newId,
  ROLE,
  ROLL_MODE,
  type AdventurerId,
  type DungeonFeatureKind,
  type DutyRequestId,
  type FeatureId,
  type InvasionId,
  type MemberId,
  type RollMode,
  type RollResult,
  type RoomId,
} from '@wo/contracts';
import {
  adventurerMaxSlashes,
  buildRoomGraph,
  dutyPool,
  healOnLeaveTier3Room,
  invasionSlashesForRoll,
  isAdventurerTakenOut,
  neighbours,
  type RollPoolFn,
} from '@wo/rules';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import type { Database } from '#client';
import {
  adventurers,
  campaigns,
  characters,
  dungeonFeatures,
  dungeonRooms,
  dutyRequests,
  invasions,
  members,
  minionPacks,
  roomLinks,
} from '#schema';
import { NotFoundError, RuleRefusedError, type CampaignTurn, type TurnActor } from '#tx';
import { activeInCampaign } from '#repositories/character.repo';

const adventurerPublicColumns = {
  id: adventurers.id,
  invasionId: adventurers.invasionId,
  name: adventurers.name,
  classKey: adventurers.classKey,
  tier: adventurers.tier,
  slashes: adventurers.slashes,
  positionOrder: adventurers.positionOrder,
  figureFile: adventurers.figureFile,
  tokenFile: adventurers.tokenFile,
} as const;

const adventurerGmColumns = {
  ...adventurerPublicColumns,
  traitsNote: adventurers.traitsNote,
  gmNotes: adventurers.gmNotes,
} as const;

type InvasionRow = typeof invasions.$inferSelect;
type FeatureRow = typeof dungeonFeatures.$inferSelect;
type DutyViewer = Pick<TurnActor, 'role' | 'memberId'>;

/** The GM may answer any duty request; a player only their own. */
function mayAnswerDuty(viewer: DutyViewer, request: { memberId: string }): boolean {
  return viewer.role === ROLE.Gm || viewer.memberId === request.memberId;
}

/** Count how often each kind of defense has been sprung this invasion. */
function countUsesByKind(features: readonly FeatureRow[]): Map<DungeonFeatureKind, number> {
  const uses = new Map<DungeonFeatureKind, number>();
  for (const { kind, timesUsedThisInvasion } of features) {
    uses.set(kind, (uses.get(kind) ?? 0) + timesUsedThisInvasion);
  }
  return uses;
}

/** Describe a defense's dice, and whether they are fewer because its kind was already sprung. */
function describeDutyDice(tier: number, pool: number) {
  return { pool, usedBefore: pool < tier };
}

/** Load the invasion screen; duty requests are included only for the GM and their owner (WO-065 / WO-073). */
export async function getInvasion(db: Database, campaignId: string, viewer: DutyViewer) {
  const [campaignRow] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId));
  if (!campaignRow) {
    return null;
  }

  const [invasionRows, roomRows, linkRows, featureRows, packRows, memberRows, charRows] =
    await Promise.all([
      db
        .select()
        .from(invasions)
        .where(eq(invasions.campaignId, campaignId))
        .orderBy(desc(invasions.createdAt)),
      db.select().from(dungeonRooms).where(eq(dungeonRooms.campaignId, campaignId)),
      db.select().from(roomLinks).where(eq(roomLinks.campaignId, campaignId)),
      db.select().from(dungeonFeatures).where(eq(dungeonFeatures.campaignId, campaignId)),
      db.select().from(minionPacks).where(eq(minionPacks.campaignId, campaignId)),
      db
        .select({ id: members.id, displayName: members.displayName })
        .from(members)
        .where(eq(members.campaignId, campaignId)),
      db
        .select({
          memberId: characters.memberId,
          name: characters.name,
          portraitFile: characters.portraitFile,
        })
        .from(characters)
        .where(activeInCampaign(campaignId)),
    ]);

  const activeInvasion = invasionRows.find((i) => i.active) ?? invasionRows[0] ?? null;

  const [adventurerRows, requestRows] = activeInvasion
    ? await Promise.all([
        viewer.role === ROLE.Gm
          ? db
              .select(adventurerGmColumns)
              .from(adventurers)
              .where(eq(adventurers.invasionId, activeInvasion.id))
              .orderBy(asc(adventurers.positionOrder))
          : db
              .select(adventurerPublicColumns)
              .from(adventurers)
              .where(eq(adventurers.invasionId, activeInvasion.id))
              .orderBy(asc(adventurers.positionOrder))
              .then((rows) => rows.map((row) => ({ ...row, traitsNote: '', gmNotes: '' }))),
        db
          .select()
          .from(dutyRequests)
          .where(eq(dutyRequests.invasionId, activeInvasion.id))
          .orderBy(desc(dutyRequests.createdAt)),
      ])
    : [[], []];

  const charByMember = new Map(charRows.map((c) => [c.memberId, c]));
  const visibleRequests = requestRows.filter((request) => mayAnswerDuty(viewer, request));
  const usesByKind = countUsesByKind(featureRows);
  const waitingByFeature = new Map(
    visibleRequests
      .filter((request) => request.status === DUTY_REQUEST_STATUS.Pending)
      .map((request) => [request.featureId, request])
  );

  return {
    campaign: campaignRow,
    invasion: activeInvasion,
    rooms: roomRows,
    links: linkRows,
    features: featureRows.map((feature) => {
      const waiting = waitingByFeature.get(feature.id);
      return {
        ...feature,
        ...describeDutyDice(
          feature.tier,
          waiting?.pool ?? dutyPool(feature.tier, usesByKind.get(feature.kind) ?? 0)
        ),
        waitingRequestId: waiting?.id ?? null,
      };
    }),
    packs: packRows,
    adventurers: adventurerRows,
    dutyRequests: visibleRequests,
    dutyOwners: memberRows.map((m) => ({
      memberId: m.id,
      displayName: charByMember.get(m.id)?.name ?? m.displayName,
      portraitFile: charByMember.get(m.id)?.portraitFile ?? 'pc-grizzik.png',
    })),
  };
}

export type InvasionScreenData = NonNullable<Awaited<ReturnType<typeof getInvasion>>>;

/** Look up a member's pending duty request in the running invasion (used for WO-073 / WO-075 phone prompt). */
export async function getPendingDutyForMember(
  db: Database,
  campaignId: string,
  memberId: string
) {
  const rows = await db
    .select({ request: dutyRequests })
    .from(dutyRequests)
    .innerJoin(invasions, eq(invasions.id, dutyRequests.invasionId))
    .where(
      and(
        eq(invasions.active, true),
        eq(dutyRequests.campaignId, campaignId),
        eq(dutyRequests.memberId, memberId),
        eq(dutyRequests.status, DUTY_REQUEST_STATUS.Pending)
      )
    )
    .orderBy(desc(dutyRequests.createdAt));
  return rows[0]?.request ?? null;
}

export type PendingDutyRequest = NonNullable<Awaited<ReturnType<typeof getPendingDutyForMember>>>;

/** Load a duty request the viewer may answer, with its room, defense and active invaders (WO-073). */
export async function getDutyRequestDetail(
  db: Database,
  campaignId: string,
  requestId: string,
  viewer: DutyViewer
) {
  const [req] = await db
    .select()
    .from(dutyRequests)
    .where(and(eq(dutyRequests.id, requestId), eq(dutyRequests.campaignId, campaignId)));
  if (!req || !mayAnswerDuty(viewer, req)) {
    return null;
  }

  const [[room], [feat], party] = await Promise.all([
    db.select({ name: dungeonRooms.name }).from(dungeonRooms).where(eq(dungeonRooms.id, req.roomId)),
    db
      .select({
        kind: dungeonFeatures.kind,
        tier: dungeonFeatures.tier,
        description: dungeonFeatures.description,
        tokenFile: dungeonFeatures.tokenFile,
      })
      .from(dungeonFeatures)
      .where(eq(dungeonFeatures.id, req.featureId)),
    db
      .select({
        id: adventurers.id,
        name: adventurers.name,
        tier: adventurers.tier,
        slashes: adventurers.slashes,
        figureFile: adventurers.figureFile,
      })
      .from(adventurers)
      .where(eq(adventurers.invasionId, req.invasionId))
      .orderBy(asc(adventurers.positionOrder)),
  ]);

  return {
    request: {
      id: req.id,
      ...describeDutyDice(feat?.tier ?? req.pool, req.pool),
      status: req.status,
      result: req.result,
      roomName: room?.name ?? 'Dungeon room',
      featureKind: feat?.kind ?? 'defense',
      featureTier: feat?.tier ?? req.pool,
      featureDescription: feat?.description ?? 'Dungeon defense',
      featureTokenFile: feat?.tokenFile ?? 'tok-trap-2.png',
    },
    invaders: party
      .filter((a) => !isAdventurerTakenOut(a.tier, a.slashes))
      .map((a) => ({ id: a.id, name: a.name, figureFile: a.figureFile })),
  };
}

export type DutyRequestDetail = NonNullable<Awaited<ReturnType<typeof getDutyRequestDetail>>>;

/** Lock the campaign and load one of its invasions, refusing one that has ended. */
async function requireRunning(turn: CampaignTurn, invasionId: string): Promise<InvasionRow> {
  await turn.lockCampaign();
  const invasion = await turn.require(invasions, invasionId);
  if (!invasion.active) {
    throw new RuleRefusedError('invasionOver', 'invasionId', 'The invasion has ended');
  }
  return invasion;
}

/** Change an invasion and put a line about it at the top of its log. */
async function updateInvasionWithLog(
  turn: CampaignTurn,
  invasion: InvasionRow,
  {
    text,
    result,
    changes,
  }: { text: string; result?: RollResult; changes?: Partial<typeof invasions.$inferInsert> }
): Promise<void> {
  const entry = { id: newId(), text, ...(result && { dice: result.dice, kept: result.kept }) };
  await turn.tx
    .update(invasions)
    .set({ ...changes, log: [entry, ...invasion.log] })
    .where(eq(invasions.id, invasion.id));
}

/** Start a fresh hunting-party invasion at the dungeon entrance, with every defense unused. */
export async function startInvasion(turn: CampaignTurn): Promise<InvasionId> {
  const { tx, campaignId } = turn;
  await turn.lockCampaign();
  const [running] = await tx
    .select({ id: invasions.id })
    .from(invasions)
    .where(and(eq(invasions.campaignId, campaignId), eq(invasions.active, true)))
    .limit(1);
  if (running) {
    throw new RuleRefusedError('invasionUnderway', 'form', 'An invasion is already underway');
  }
  const rooms = await tx.select().from(dungeonRooms).where(eq(dungeonRooms.campaignId, campaignId));
  const entry = rooms.find((r) => r.roomKey === 'entrance') ?? rooms[0];
  if (!entry) {
    throw new RuleRefusedError('dungeonHasNoRooms', 'form', 'The dungeon has no rooms to invade');
  }

  await tx
    .update(dungeonFeatures)
    .set({ timesUsedThisInvasion: 0 })
    .where(eq(dungeonFeatures.campaignId, campaignId));
  const invasionId = newId<InvasionId>();
  await tx.insert(invasions).values({
    id: invasionId,
    campaignId,
    name: 'Adventuring party',
    subtitle: 'Fresh invasion entering the lair',
    active: true,
    currentRoomId: entry.id,
    visitedRoomIds: [entry.id],
    log: [{ id: newId(), text: `Party enters ${entry.name}` }],
  });
  await tx.insert(adventurers).values([
    {
      id: newId(),
      invasionId,
      name: 'Ser Aldric',
      classKey: 'knight',
      tier: 3,
      slashes: 0,
      figureFile: 'adv-knight.png',
      tokenFile: 'atok-knight.png',
      positionOrder: 0,
    },
    {
      id: newId(),
      invasionId,
      name: 'Tamsin',
      classKey: 'ranger',
      tier: 2,
      slashes: 0,
      figureFile: 'afig-ranger.png',
      tokenFile: 'atok-ranger.png',
      positionOrder: 1,
    },
  ]);
  await turn.emit({
    type: 'invasion.started',
    visibility: 'all',
    payload: { invasionId, name: 'Adventuring party', entryRoomId: entry.id as RoomId },
  });
  return invasionId;
}

/** Roll 2d pathing for a running invasion and log it. */
export async function rollInvasionPathing(
  turn: CampaignTurn,
  invasionId: string,
  roll: RollPoolFn
): Promise<void> {
  const invasion = await requireRunning(turn, invasionId);
  const result = await roll(2);
  await updateInvasionWithLog(turn, invasion, { text: 'Pathing roll (2d)', result });
  await turn.emit({
    type: 'roll.made',
    visibility: 'all',
    payload: {
      actorName: 'GM',
      purpose: 'pathing',
      label: 'Pathing roll',
      pool: 2,
      mode: 'app',
      result,
    },
  });
}

/** Move the invading party into a connected room, healing those still standing on leaving a tier 3 room. */
export async function moveInvasion(
  turn: CampaignTurn,
  input: { invasionId: string; toRoomId: string }
): Promise<void> {
  const { tx, campaignId } = turn;
  const invasion = await requireRunning(turn, input.invasionId);
  const destination = await turn.require(dungeonRooms, input.toRoomId);

  if (invasion.currentRoomId) {
    const [from, links, party] = await Promise.all([
      turn.require(dungeonRooms, invasion.currentRoomId),
      tx.select().from(roomLinks).where(eq(roomLinks.campaignId, campaignId)),
      tx.select().from(adventurers).where(eq(adventurers.invasionId, invasion.id)),
    ]);
    if (!neighbours(buildRoomGraph(links), from.id).includes(destination.id)) {
      throw new RuleRefusedError(
        'roomNotConnected',
        'toRoomId',
        'The party can only move into a connected room'
      );
    }
    await Promise.all(
      party
        .filter((adv) => !isAdventurerTakenOut(adv.tier, adv.slashes))
        .map((adv) => ({ ...adv, healed: healOnLeaveTier3Room(adv.slashes, from.tier) }))
        .filter((adv) => adv.healed !== adv.slashes)
        .map((adv) =>
          tx.update(adventurers).set({ slashes: adv.healed }).where(eq(adventurers.id, adv.id))
        )
    );
  }

  await updateInvasionWithLog(turn, invasion, {
    text: `Party moves into ${destination.name}`,
    changes: {
      currentRoomId: destination.id,
      visitedRoomIds: [...invasion.visitedRoomIds, destination.id],
    },
  });
  await turn.emit({
    type: 'invasion.moved',
    visibility: 'all',
    payload: {
      invasionId: invasion.id as InvasionId,
      toRoomId: destination.id as RoomId,
      pathingResult: null,
    },
  });
}

async function findWaitingRequest(turn: CampaignTurn, invasionId: string, featureId: string) {
  const [request] = await turn.tx
    .select()
    .from(dutyRequests)
    .where(
      and(
        eq(dutyRequests.invasionId, invasionId),
        eq(dutyRequests.featureId, featureId),
        eq(dutyRequests.status, DUTY_REQUEST_STATUS.Pending)
      )
    )
    .limit(1);
  return request ?? null;
}

/** Mark a defense used and return its pool, a die smaller once its kind was used this invasion. */
async function springDefense(turn: CampaignTurn, feature: FeatureRow): Promise<number> {
  const features = await turn.tx
    .select()
    .from(dungeonFeatures)
    .where(eq(dungeonFeatures.campaignId, turn.campaignId));
  await turn.tx
    .update(dungeonFeatures)
    .set({ timesUsedThisInvasion: sql`${dungeonFeatures.timesUsedThisInvasion} + 1` })
    .where(eq(dungeonFeatures.id, feature.id));
  return dutyPool(feature.tier, countUsesByKind(features).get(feature.kind) ?? 0);
}

/** Spring a defense and ask its owner to roll; asking again returns the request already waiting. */
export async function requestInvasionDuty(
  turn: CampaignTurn,
  input: { invasionId: string; featureId: string }
): Promise<DutyRequestId> {
  const invasion = await requireRunning(turn, input.invasionId);
  const feature = await turn.require(dungeonFeatures, input.featureId);
  if (!feature.dutyMemberId) {
    throw new RuleRefusedError('defenseHasNoOwner', 'featureId', 'Nobody has this defense as a duty');
  }
  const waiting = await findWaitingRequest(turn, invasion.id, feature.id);
  if (waiting) {
    return waiting.id as DutyRequestId;
  }

  const pool = await springDefense(turn, feature);
  const requestId = newId<DutyRequestId>();
  await turn.tx.insert(dutyRequests).values({
    id: requestId,
    campaignId: turn.campaignId,
    invasionId: invasion.id,
    featureId: feature.id,
    roomId: feature.roomId,
    memberId: feature.dutyMemberId,
    pool,
    status: DUTY_REQUEST_STATUS.Pending,
  });
  await turn.emit({
    type: 'invasion.duty_requested',
    visibility: 'all',
    payload: {
      invasionId: invasion.id as InvasionId,
      requestId,
      featureId: feature.id as FeatureId,
      roomId: feature.roomId as RoomId,
      memberId: feature.dutyMemberId as MemberId,
      pool,
    },
  });
  return requestId;
}

/** Apply front-adventurer slashes for a duty roll and return the log suffix. */
async function applyDutySlashes(
  turn: CampaignTurn,
  invasionId: string,
  result: RollResult
): Promise<string> {
  const slashes = invasionSlashesForRoll(result);
  if (slashes <= 0) {
    return '';
  }
  const party = await turn.tx
    .select()
    .from(adventurers)
    .where(eq(adventurers.invasionId, invasionId))
    .orderBy(asc(adventurers.positionOrder));
  const front = party.find((a) => !isAdventurerTakenOut(a.tier, a.slashes));
  if (!front) {
    return '';
  }
  const nextSlashes = Math.min(adventurerMaxSlashes(front.tier), front.slashes + slashes);
  await turn.tx
    .update(adventurers)
    .set({ slashes: nextSlashes })
    .where(eq(adventurers.id, front.id));
  return ` · +${slashes} slash${slashes === 1 ? '' : 'es'} on ${front.name}`;
}

/** Close a waiting request if there is one, apply the dice, log them and emit invasion.duty_rolled. */
async function settleDuty(
  turn: CampaignTurn,
  duty: {
    invasion: InvasionRow;
    feature: FeatureRow;
    requestId: string | null;
    memberId: string | null;
    label: string;
    pool: number;
    mode: RollMode;
  },
  roll: RollPoolFn
): Promise<void> {
  const { invasion, feature, pool, mode } = duty;
  const result = mode === ROLL_MODE.App ? await roll(pool) : null;
  if (duty.requestId) {
    await turn.tx
      .update(dutyRequests)
      .set({ status: DUTY_REQUEST_STATUS.Rolled, mode, result })
      .where(eq(dutyRequests.id, duty.requestId));
  }
  if (result) {
    const note = await applyDutySlashes(turn, invasion.id, result);
    await updateInvasionWithLog(turn, invasion, {
      text: `${duty.label} (${pool}d)${note}`,
      result,
    });
  }
  await turn.emit({
    type: 'invasion.duty_rolled',
    visibility: 'all',
    payload: {
      invasionId: invasion.id as InvasionId,
      featureId: feature.id as FeatureId,
      memberId: duty.memberId as MemberId | null,
      pool,
      mode,
      result,
    },
  });
}

/**
 * Roll a defense as GM. With a requestId this only answers that request, and does nothing if it is
 * already closed; without one it springs the defense, or answers the request waiting on it.
 */
export async function gmRollInvasionDuty(
  turn: CampaignTurn,
  input: { invasionId: string; featureId: string; requestId?: string },
  roll: RollPoolFn
): Promise<void> {
  const invasion = await requireRunning(turn, input.invasionId);
  const feature = await turn.require(dungeonFeatures, input.featureId);
  const request = input.requestId
    ? await turn.require(dutyRequests, input.requestId)
    : await findWaitingRequest(turn, invasion.id, feature.id);
  if (request && (request.invasionId !== invasion.id || request.featureId !== feature.id)) {
    throw new NotFoundError('duty request belongs to another defense');
  }
  if (request && request.status !== DUTY_REQUEST_STATUS.Pending) {
    return;
  }
  await settleDuty(
    turn,
    {
      invasion,
      feature,
      requestId: request?.id ?? null,
      memberId: null,
      label: feature.description,
      pool: request?.pool ?? (await springDefense(turn, feature)),
      mode: ROLL_MODE.App,
    },
    roll
  );
}

/** Answer a waiting duty request, in the app or at the table; only its owner or the GM may. */
export async function playerRollInvasionDuty(
  turn: CampaignTurn,
  input: { requestId: string; mode: RollMode },
  roll: RollPoolFn
): Promise<void> {
  await turn.lockCampaign();
  const request = await turn.require(dutyRequests, input.requestId);
  if (!mayAnswerDuty(turn.actor, request)) {
    throw new NotFoundError('duty request belongs to another member');
  }
  if (request.status === DUTY_REQUEST_STATUS.Rolled) {
    return;
  }
  const invasion = await requireRunning(turn, request.invasionId);
  if (request.status === DUTY_REQUEST_STATUS.Cancelled) {
    return;
  }
  const feature = await turn.require(dungeonFeatures, request.featureId);
  await settleDuty(
    turn,
    {
      invasion,
      feature,
      requestId: request.id,
      memberId: turn.actor.memberId,
      label: `${turn.actor.displayName} rolled ${feature.description}`,
      pool: request.pool,
      mode: input.mode,
    },
    roll
  );
}

/** Add or remove slashes on an invading adventurer and emit invasion.slash_added. */
export async function addAdventurerSlash(
  turn: CampaignTurn,
  input: { invasionId: string; adventurerId: string; delta: number }
): Promise<void> {
  const invasion = await requireRunning(turn, input.invasionId);
  const [adv] = await turn.tx
    .select()
    .from(adventurers)
    .where(and(eq(adventurers.id, input.adventurerId), eq(adventurers.invasionId, invasion.id)));
  if (!adv) {
    throw new NotFoundError('adventurer not found in invasion');
  }
  const next = Math.max(0, Math.min(adventurerMaxSlashes(adv.tier), adv.slashes + input.delta));
  await turn.tx.update(adventurers).set({ slashes: next }).where(eq(adventurers.id, adv.id));
  await turn.emit({
    type: 'invasion.slash_added',
    visibility: 'all',
    payload: {
      invasionId: invasion.id as InvasionId,
      adventurerId: adv.id as AdventurerId,
      slashes: next,
      takenOut: isAdventurerTakenOut(adv.tier, next),
    },
  });
}

/** Roll 2d sanctum engagement for a running invasion and emit roll.made. */
export async function rollInvasionEngagement(
  turn: CampaignTurn,
  invasionId: string,
  roll: RollPoolFn
): Promise<void> {
  const invasion = await requireRunning(turn, invasionId);
  const result = await roll(2);
  await updateInvasionWithLog(turn, invasion, {
    text: 'Sanctum engagement (2d)',
    result,
    changes: { engagementRoll: result },
  });
  await turn.emit({
    type: 'roll.made',
    visibility: 'all',
    payload: {
      actorName: 'GM',
      purpose: 'engagement',
      label: 'Sanctum engagement',
      pool: 2,
      mode: 'app',
      result,
    },
  });
}

/** End an invasion, cancel its waiting duty requests and emit invasion.ended; ending one that is already over changes nothing. */
export async function endInvasion(turn: CampaignTurn, invasionId: string): Promise<void> {
  await turn.lockCampaign();
  const invasion = await turn.require(invasions, invasionId);
  if (!invasion.active) {
    return;
  }
  await turn.tx.update(invasions).set({ active: false }).where(eq(invasions.id, invasion.id));
  await turn.tx
    .update(dutyRequests)
    .set({ status: DUTY_REQUEST_STATUS.Cancelled })
    .where(
      and(
        eq(dutyRequests.invasionId, invasion.id),
        eq(dutyRequests.status, DUTY_REQUEST_STATUS.Pending)
      )
    );
  await turn.emit({
    type: 'invasion.ended',
    visibility: 'all',
    payload: { invasionId: invasion.id as InvasionId, engagementResult: null },
  });
}
