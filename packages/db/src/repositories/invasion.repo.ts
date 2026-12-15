import {
  DUTY_REQUEST_STATUS,
  newId,
  type AdventurerId,
  type DutyRequestId,
  type FeatureId,
  type InvasionId,
  type MemberId,
  type RollResult,
  type RoomId,
} from '@wo/contracts';
import {
  adventurerMaxSlashes,
  healOnLeaveTier3Room,
  invasionSlashesForRoll,
  isAdventurerTakenOut,
  type RollPoolFn,
} from '@wo/rules';
import { and, asc, desc, eq } from 'drizzle-orm';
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
import type { CommitContext } from '#tx';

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

/** Load active invasion, dungeon map, adventurers, packs, and duty requests (WO-065 / WO-073). */
export async function getInvasion(db: Database, campaignId: string, includeGmOnly: boolean) {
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
        .where(eq(characters.campaignId, campaignId)),
    ]);

  const activeInvasion = invasionRows.find((i) => i.active) ?? invasionRows[0] ?? null;

  const [adventurerRows, requestRows] = activeInvasion
    ? await Promise.all([
        includeGmOnly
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

  return {
    campaign: campaignRow,
    invasion: activeInvasion,
    rooms: roomRows,
    links: linkRows,
    features: featureRows,
    packs: packRows,
    adventurers: adventurerRows,
    dutyRequests: requestRows,
    dutyOwners: memberRows.map((m) => ({
      memberId: m.id,
      displayName: charByMember.get(m.id)?.name ?? m.displayName,
      portraitFile: charByMember.get(m.id)?.portraitFile ?? 'pc-grizzik.png',
    })),
  };
}

export type InvasionScreenData = NonNullable<Awaited<ReturnType<typeof getInvasion>>>;

/** Look up a pending duty request for a specific member (used for WO-073 / WO-075 phone prompt). */
export async function getPendingDutyForMember(
  db: Database,
  campaignId: string,
  memberId: string
) {
  const rows = await db
    .select()
    .from(dutyRequests)
    .where(
      and(
        eq(dutyRequests.campaignId, campaignId),
        eq(dutyRequests.memberId, memberId),
        eq(dutyRequests.status, DUTY_REQUEST_STATUS.Pending)
      )
    )
    .orderBy(desc(dutyRequests.createdAt));
  return rows[0] ?? null;
}

export type PendingDutyRequest = NonNullable<Awaited<ReturnType<typeof getPendingDutyForMember>>>;

/** Load a single duty request with its room, defense feature, and active invaders (WO-073). */
export async function getDutyRequestDetail(
  db: Database,
  campaignId: string,
  requestId: string
) {
  const [req] = await db
    .select()
    .from(dutyRequests)
    .where(and(eq(dutyRequests.id, requestId), eq(dutyRequests.campaignId, campaignId)));
  if (!req) {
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
        timesUsedThisInvasion: dungeonFeatures.timesUsedThisInvasion,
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
      pool: req.pool,
      status: req.status,
      result: req.result,
      roomName: room?.name ?? 'Dungeon room',
      featureKind: feat?.kind ?? 'defense',
      featureTier: feat?.tier ?? req.pool,
      featureDescription: feat?.description ?? 'Dungeon defense',
      featureTokenFile: feat?.tokenFile ?? 'tok-trap-2.png',
      timesUsedBefore: feat?.timesUsedThisInvasion ?? 0,
    },
    invaders: party
      .filter((a) => !isAdventurerTakenOut(a.tier, a.slashes))
      .map((a) => ({ id: a.id, name: a.name, figureFile: a.figureFile })),
  };
}

export type DutyRequestDetail = NonNullable<Awaited<ReturnType<typeof getDutyRequestDetail>>>;

/** Start a fresh hunting-party invasion at the dungeon entrance. */
export async function startInvasion(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null
): Promise<InvasionId | null> {
  const rooms = await commitCtx.tx
    .select()
    .from(dungeonRooms)
    .where(eq(dungeonRooms.campaignId, campaignId));
  const entry = rooms.find((r) => r.roomKey === 'entrance') ?? rooms[0];
  if (!entry) {
    return null;
  }
  const invasionId = newId<InvasionId>();
  await commitCtx.tx.insert(invasions).values({
    id: invasionId,
    campaignId,
    name: 'Adventuring party',
    subtitle: 'Fresh invasion entering the lair',
    active: true,
    currentRoomId: entry.id,
    visitedRoomIds: [entry.id],
    log: [{ id: newId(), text: `Party enters ${entry.name}` }],
  });
  await commitCtx.tx.insert(adventurers).values([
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
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'invasion.started',
    visibility: 'all',
    payload: { invasionId, name: 'Adventuring party', entryRoomId: entry.id as RoomId },
  });
  return invasionId;
}

/** Roll 2d pathing for an active invasion and prepend the dice entry to the invasion log. */
export async function rollInvasionPathing(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  invasionId: string,
  roll: RollPoolFn
): Promise<void> {
  const [inv] = await commitCtx.tx
    .select()
    .from(invasions)
    .where(and(eq(invasions.id, invasionId), eq(invasions.campaignId, campaignId)));
  if (!inv) {
    return;
  }
  const result = await roll(2);
  const nextLog = [
    { id: newId(), text: 'Pathing roll (2d)', dice: result.dice, kept: result.kept },
    ...inv.log,
  ];
  await commitCtx.tx.update(invasions).set({ log: nextLog }).where(eq(invasions.id, inv.id));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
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

/** Move the invading party to a destination room (applying tier-3 room healing when leaving). */
export async function moveInvasion(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  input: { invasionId: string; toRoomId: string }
): Promise<void> {
  const [[inv], [destRoom]] = await Promise.all([
    commitCtx.tx
      .select()
      .from(invasions)
      .where(and(eq(invasions.id, input.invasionId), eq(invasions.campaignId, campaignId))),
    commitCtx.tx
      .select()
      .from(dungeonRooms)
      .where(and(eq(dungeonRooms.id, input.toRoomId), eq(dungeonRooms.campaignId, campaignId))),
  ]);
  if (!inv || !destRoom) {
    return;
  }

  if (inv.currentRoomId) {
    const [[fromRoom], party] = await Promise.all([
      commitCtx.tx.select().from(dungeonRooms).where(eq(dungeonRooms.id, inv.currentRoomId)),
      commitCtx.tx.select().from(adventurers).where(eq(adventurers.invasionId, inv.id)),
    ]);
    if (fromRoom && fromRoom.tier >= 3) {
      const healUpdates = party
        .map((adv) => ({
          id: adv.id,
          healed: healOnLeaveTier3Room(adv.slashes, fromRoom.tier),
          prev: adv.slashes,
        }))
        .filter((entry) => entry.healed !== entry.prev);
      await Promise.all(
        healUpdates.map((entry) =>
          commitCtx.tx
            .update(adventurers)
            .set({ slashes: entry.healed })
            .where(eq(adventurers.id, entry.id))
        )
      );
    }
  }

  const visited = [...inv.visitedRoomIds, destRoom.id];
  const nextLog = [{ id: newId(), text: `Party moves into ${destRoom.name}` }, ...inv.log];
  await commitCtx.tx
    .update(invasions)
    .set({ currentRoomId: destRoom.id, visitedRoomIds: visited, log: nextLog })
    .where(eq(invasions.id, inv.id));

  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'invasion.moved',
    visibility: 'all',
    payload: {
      invasionId: inv.id as InvasionId,
      toRoomId: destRoom.id as RoomId,
      pathingResult: null,
    },
  });
}

/** Create a pending player duty-roll prompt and emit invasion.duty_requested. */
export async function requestInvasionDuty(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  input: {
    invasionId: string;
    featureId: string;
    roomId: string;
    memberId: string;
    pool: number;
  }
): Promise<DutyRequestId> {
  const requestId = newId<DutyRequestId>();
  await commitCtx.tx.insert(dutyRequests).values({
    id: requestId,
    campaignId,
    invasionId: input.invasionId,
    featureId: input.featureId,
    roomId: input.roomId,
    memberId: input.memberId,
    pool: input.pool,
    status: DUTY_REQUEST_STATUS.Pending,
  });
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'invasion.duty_requested',
    visibility: 'all',
    payload: {
      invasionId: input.invasionId as InvasionId,
      requestId,
      featureId: input.featureId as FeatureId,
      roomId: input.roomId as RoomId,
      memberId: input.memberId as MemberId,
      pool: input.pool,
    },
  });
  return requestId;
}

/** Apply front-adventurer slashes for a duty roll and return the log suffix. */
async function applyDutySlashes(
  commitCtx: CommitContext,
  invasionId: string,
  result: RollResult
): Promise<string> {
  const slashes = invasionSlashesForRoll(result);
  if (slashes <= 0) {
    return '';
  }
  const party = await commitCtx.tx
    .select()
    .from(adventurers)
    .where(eq(adventurers.invasionId, invasionId))
    .orderBy(asc(adventurers.positionOrder));
  const front = party.find((a) => !isAdventurerTakenOut(a.tier, a.slashes));
  if (!front) {
    return '';
  }
  const nextSlashes = Math.min(adventurerMaxSlashes(front.tier), front.slashes + slashes);
  await commitCtx.tx
    .update(adventurers)
    .set({ slashes: nextSlashes })
    .where(eq(adventurers.id, front.id));
  return ` · +${slashes} slash${slashes === 1 ? '' : 'es'} on ${front.name}`;
}

/** Roll a room defense directly as GM, mark feature used, slash front adventurer, and log. */
export async function gmRollInvasionDuty(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  input: { invasionId: string; featureId: string; pool: number },
  roll: RollPoolFn
): Promise<void> {
  const [[inv], [feat]] = await Promise.all([
    commitCtx.tx
      .select()
      .from(invasions)
      .where(and(eq(invasions.id, input.invasionId), eq(invasions.campaignId, campaignId))),
    commitCtx.tx
      .select()
      .from(dungeonFeatures)
      .where(and(eq(dungeonFeatures.id, input.featureId), eq(dungeonFeatures.campaignId, campaignId))),
  ]);
  if (!inv || !feat) {
    return;
  }

  const result = await roll(input.pool);
  await commitCtx.tx
    .update(dungeonFeatures)
    .set({ timesUsedThisInvasion: feat.timesUsedThisInvasion + 1 })
    .where(eq(dungeonFeatures.id, feat.id));

  const targetLabel = await applyDutySlashes(commitCtx, inv.id, result);
  const nextLog = [
    {
      id: newId(),
      text: `${feat.description} (${input.pool}d)${targetLabel}`,
      dice: result.dice,
      kept: result.kept,
    },
    ...inv.log,
  ];
  await commitCtx.tx.update(invasions).set({ log: nextLog }).where(eq(invasions.id, inv.id));

  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'invasion.duty_rolled',
    visibility: 'all',
    payload: {
      invasionId: inv.id as InvasionId,
      featureId: feat.id as FeatureId,
      memberId: null,
      pool: input.pool,
      mode: 'app',
      result,
    },
  });
}

/** Complete a player's pending duty-roll request in app or table mode and emit invasion.duty_rolled. */
export async function playerRollInvasionDuty(
  commitCtx: CommitContext,
  campaignId: string,
  actor: { memberId: string | null; displayName: string },
  input: { requestId: string; mode: 'app' | 'table' },
  roll: RollPoolFn
): Promise<void> {
  const [req] = await commitCtx.tx
    .select()
    .from(dutyRequests)
    .where(and(eq(dutyRequests.id, input.requestId), eq(dutyRequests.campaignId, campaignId)));
  if (!req || req.status === DUTY_REQUEST_STATUS.Rolled) {
    return;
  }

  const [[feat], [inv]] = await Promise.all([
    commitCtx.tx.select().from(dungeonFeatures).where(eq(dungeonFeatures.id, req.featureId)),
    commitCtx.tx.select().from(invasions).where(eq(invasions.id, req.invasionId)),
  ]);

  const result = input.mode === 'app' ? await roll(req.pool) : null;
  await commitCtx.tx
    .update(dutyRequests)
    .set({ status: DUTY_REQUEST_STATUS.Rolled, mode: input.mode, result })
    .where(eq(dutyRequests.id, req.id));

  if (feat) {
    await commitCtx.tx
      .update(dungeonFeatures)
      .set({ timesUsedThisInvasion: feat.timesUsedThisInvasion + 1 })
      .where(eq(dungeonFeatures.id, feat.id));
  }

  if (result && inv) {
    const note = await applyDutySlashes(commitCtx, inv.id, result);
    const nextLog = [
      {
        id: newId(),
        text: `${actor.displayName} rolled ${feat?.description ?? 'defense'} (${req.pool}d)${note}`,
        dice: result.dice,
        kept: result.kept,
      },
      ...inv.log,
    ];
    await commitCtx.tx.update(invasions).set({ log: nextLog }).where(eq(invasions.id, inv.id));
  }

  await commitCtx.writeEvent(campaignId, actor.memberId, {
    type: 'invasion.duty_rolled',
    visibility: 'all',
    payload: {
      invasionId: req.invasionId as InvasionId,
      featureId: req.featureId as FeatureId,
      memberId: (actor.memberId as MemberId | null) ?? null,
      pool: req.pool,
      mode: input.mode,
      result,
    },
  });
}

/** Add or remove slashes on an invading adventurer and emit invasion.slash_added. */
export async function addAdventurerSlash(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  input: { invasionId: string; adventurerId: string; delta: number }
): Promise<void> {
  const [adv] = await commitCtx.tx
    .select()
    .from(adventurers)
    .where(and(eq(adventurers.id, input.adventurerId), eq(adventurers.invasionId, input.invasionId)));
  if (!adv) {
    return;
  }
  const next = Math.max(0, Math.min(adventurerMaxSlashes(adv.tier), adv.slashes + input.delta));
  await commitCtx.tx.update(adventurers).set({ slashes: next }).where(eq(adventurers.id, adv.id));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'invasion.slash_added',
    visibility: 'all',
    payload: {
      invasionId: input.invasionId as InvasionId,
      adventurerId: adv.id as AdventurerId,
      slashes: next,
      takenOut: isAdventurerTakenOut(adv.tier, next),
    },
  });
}

/** Roll 2d sanctum engagement for an invasion and emit roll.made. */
export async function rollInvasionEngagement(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  invasionId: string,
  roll: RollPoolFn
): Promise<void> {
  const [inv] = await commitCtx.tx
    .select()
    .from(invasions)
    .where(and(eq(invasions.id, invasionId), eq(invasions.campaignId, campaignId)));
  if (!inv) {
    return;
  }
  const result = await roll(2);
  const nextLog = [
    { id: newId(), text: 'Sanctum engagement (2d)', dice: result.dice, kept: result.kept },
    ...inv.log,
  ];
  await commitCtx.tx
    .update(invasions)
    .set({ engagementRoll: result, log: nextLog })
    .where(eq(invasions.id, inv.id));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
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

/** Mark an invasion inactive and emit invasion.ended. */
export async function endInvasion(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  invasionId: string
): Promise<void> {
  await commitCtx.tx
    .update(invasions)
    .set({ active: false })
    .where(and(eq(invasions.id, invasionId), eq(invasions.campaignId, campaignId)));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'invasion.ended',
    visibility: 'all',
    payload: { invasionId: invasionId as InvasionId, engagementResult: null },
  });
}
