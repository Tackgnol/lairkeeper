import {
  DEFAULT_ROOM_GLYPH,
  featureTokenFor,
  newId,
  type DungeonFeatureKind,
  type FeatureId,
  type RoomId,
} from '@wo/contracts';
import { projectRequirement } from '@wo/rules';
import { and, asc, eq, or } from 'drizzle-orm';
import type { Database } from '#client';
import {
  campaigns,
  characters,
  dungeonFeatures,
  dungeonRooms,
  members,
  minionPacks,
  refRooms,
  roomLinks,
} from '#schema';
import type { CampaignTurn, CommitContext } from '#tx';

/** Load all data required for the Dungeon Builder screen (WO-062). */
export async function getDungeon(db: Database, campaignId: string) {
  const [campaignRow] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId));
  if (!campaignRow) {
    return null;
  }

  const [roomRows, linkRows, featureRows, packRows, memberRows, characterRows, refRoomRows] =
    await Promise.all([
      db
        .select()
        .from(dungeonRooms)
        .where(eq(dungeonRooms.campaignId, campaignId))
        .orderBy(asc(dungeonRooms.x), asc(dungeonRooms.y)),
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
      db.select().from(refRooms).orderBy(asc(refRooms.key)),
    ]);

  const charByMember = new Map(characterRows.map((c) => [c.memberId, c]));

  return {
    campaign: campaignRow,
    rooms: roomRows,
    links: linkRows,
    features: featureRows,
    packs: packRows,
    dutyOwners: memberRows.map((m) => ({
      memberId: m.id,
      displayName: charByMember.get(m.id)?.name ?? m.displayName,
      portraitFile: charByMember.get(m.id)?.portraitFile ?? 'pc-grizzik.png',
    })),
    themeRooms: refRoomRows.filter((r) => r.themeKey === campaignRow.themeKey),
    structuralRooms: refRoomRows.filter((r) => r.themeKey === null),
  };
}

export type DungeonScreenData = NonNullable<Awaited<ReturnType<typeof getDungeon>>>;

/** Update the campaign's dungeon tier and emit dungeon.tier_changed. */
export async function setDungeonTier(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  tier: number
): Promise<void> {
  await commitCtx.tx
    .update(campaigns)
    .set({ dungeonTier: tier })
    .where(eq(campaigns.id, campaignId));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'dungeon.tier_changed',
    visibility: 'all',
    payload: { tier },
  });
}

/** Raise the dungeon tier and add a creature lair of that tier, holding a creature on GM duty. */
export async function growDungeon(turn: CampaignTurn, tier: number): Promise<void> {
  await turn.tx
    .update(campaigns)
    .set({ dungeonTier: tier })
    .where(eq(campaigns.id, turn.campaignId));
  await turn.emit({ type: 'dungeon.tier_changed', visibility: 'all', payload: { tier } });

  const existing = await turn.tx
    .select({ y: dungeonRooms.y, height: dungeonRooms.height })
    .from(dungeonRooms)
    .where(eq(dungeonRooms.campaignId, turn.campaignId));
  const roomId = newId<RoomId>();
  await turn.tx.insert(dungeonRooms).values({
    id: roomId,
    campaignId: turn.campaignId,
    roomKey: 'creature_lair',
    name: 'Creature Lair',
    kind: 'Creature lair',
    effect: 'Attracts a new dungeon-tier creature during recovery if empty.',
    x: 240,
    // Below every other room, since nobody is placing this one by hand.
    y: Math.max(0, ...existing.map((room) => room.y + room.height + 60)),
    tier,
    glyphFile: 'tok-room-clair.png',
  });
  await turn.emit({
    type: 'dungeon.room_built',
    visibility: 'all',
    payload: { roomId, roomKey: 'creature_lair', name: 'Creature Lair' },
  });

  const featureId = newId<FeatureId>();
  const description = `Newly arrived tier ${tier} creature.`;
  await turn.tx.insert(dungeonFeatures).values({
    id: featureId,
    campaignId: turn.campaignId,
    roomId,
    kind: 'creature',
    tier,
    description,
    dutyMemberId: turn.actor.memberId,
    tokenFile: featureTokenFor('creature'),
  });
  await turn.emit({
    type: 'dungeon.feature_added',
    visibility: 'all',
    payload: { featureId, roomId, kind: 'creature', tier, description },
  });
}

/** Carve a new dungeon room, optionally link it to an existing room, and emit dungeon.room_built. */
export async function addDungeonRoom(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  input: { name: string; tier: number; linkToRoomId?: string }
): Promise<RoomId> {
  const existing = await commitCtx.tx
    .select({ id: dungeonRooms.id })
    .from(dungeonRooms)
    .where(eq(dungeonRooms.campaignId, campaignId));
  const roomId = newId<RoomId>();
  const offset = existing.length % 4;
  const roomKey = input.name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  const requirement = projectRequirement(input.tier);
  await commitCtx.tx.insert(dungeonRooms).values({
    id: roomId,
    campaignId,
    roomKey,
    name: input.name,
    kind: `Room, tier ${input.tier}`,
    effect: 'Newly carved chamber.',
    level: 1,
    x: 60 + offset * 170,
    y: 340,
    width: 120,
    height: 76,
    tilt: 0.3,
    tier: input.tier,
    isBuilding: requirement.kind === 'clock',
    buildFilled: 0,
    buildSize: requirement.segments,
    atmosphericTraits: ['Damp'],
    glyphFile: DEFAULT_ROOM_GLYPH,
  });
  if (input.linkToRoomId) {
    await commitCtx.tx.insert(roomLinks).values({
      id: newId(),
      campaignId,
      fromRoomId: input.linkToRoomId,
      toRoomId: roomId,
    });
  }
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'dungeon.room_built',
    visibility: 'all',
    payload: { roomId, roomKey, name: input.name },
  });
  return roomId;
}

/** Add a lock, trap, trick, or creature defense to a dungeon room. */
export async function addDungeonFeature(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  input: {
    roomId: string;
    kind: DungeonFeatureKind;
    tier: number;
    description: string;
    dutyMemberId?: string;
  }
): Promise<FeatureId> {
  const featureId = newId<FeatureId>();
  await commitCtx.tx.insert(dungeonFeatures).values({
    id: featureId,
    campaignId,
    roomId: input.roomId,
    kind: input.kind,
    tier: input.tier,
    description: input.description,
    dutyMemberId: input.dutyMemberId || null,
    tokenFile: featureTokenFor(input.kind),
  });
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'dungeon.feature_added',
    visibility: 'all',
    payload: {
      featureId,
      roomId: input.roomId as RoomId,
      kind: input.kind,
      tier: input.tier,
      description: input.description,
    },
  });
  return featureId;
}

/** Persist a room's dragged map position and emit dungeon.room_moved. */
export async function moveDungeonRoom(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  input: { roomId: string; x: number; y: number }
): Promise<void> {
  const x = Math.round(input.x);
  const y = Math.round(input.y);
  const [updated] = await commitCtx.tx
    .update(dungeonRooms)
    .set({ x, y })
    .where(and(eq(dungeonRooms.id, input.roomId), eq(dungeonRooms.campaignId, campaignId)))
    .returning({ id: dungeonRooms.id });
  if (!updated) {
    return;
  }
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'dungeon.room_moved',
    visibility: 'all',
    payload: { roomId: updated.id as RoomId, x, y },
  });
}

/** Link two dungeon rooms with an undirected corridor if not already linked. */
export async function addRoomLink(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  input: { fromRoomId: string; toRoomId: string }
): Promise<string | null> {
  if (input.fromRoomId === input.toRoomId) {
    return null;
  }
  const existing = await commitCtx.tx
    .select({ id: roomLinks.id })
    .from(roomLinks)
    .where(
      and(
        eq(roomLinks.campaignId, campaignId),
        or(
          and(eq(roomLinks.fromRoomId, input.fromRoomId), eq(roomLinks.toRoomId, input.toRoomId)),
          and(eq(roomLinks.fromRoomId, input.toRoomId), eq(roomLinks.toRoomId, input.fromRoomId))
        )
      )
    );
  if (existing.length > 0) {
    return existing[0]!.id;
  }
  const linkId = newId();
  await commitCtx.tx.insert(roomLinks).values({
    id: linkId,
    campaignId,
    fromRoomId: input.fromRoomId,
    toRoomId: input.toRoomId,
  });
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'dungeon.link_added',
    visibility: 'all',
    payload: {
      fromRoomId: input.fromRoomId as RoomId,
      toRoomId: input.toRoomId as RoomId,
    },
  });
  return linkId;
}

/** Remove an existing corridor link between dungeon rooms. */
export async function removeRoomLink(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  linkId: string
): Promise<void> {
  const [removed] = await commitCtx.tx
    .delete(roomLinks)
    .where(and(eq(roomLinks.id, linkId), eq(roomLinks.campaignId, campaignId)))
    .returning({ id: roomLinks.id });
  if (!removed) {
    return;
  }
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'dungeon.link_removed',
    visibility: 'all',
    payload: { linkId: removed.id },
  });
}
