import { randomBytes } from 'node:crypto';
import { newId, type CampaignId, type MemberId, type DungeonThemeKey } from '@wo/contracts';
import { and, desc, eq, inArray } from 'drizzle-orm';
import type { Database } from '#client';
import {
  campaigns,
  characters,
  invasions,
  masterPlanSteps,
  members,
  pocketedFallouts,
} from '#schema';
import { commit, type EventPublisher } from '#tx';
import { characterOrder } from '#repositories/character.repo';
import { getPendingDutyForMember } from '#repositories/invasion.repo';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Generate a 7-character join code: 4 letters derived from the lair name + 3 unambiguous chars. */
export function generateJoinCode(lairName: string): string {
  const letters = lairName
    .toUpperCase()
    .replace(/^THE\s+/, '')
    .replace(/[^A-Z]/g, '');
  const prefix = (letters + 'LAIR').slice(0, 4);
  const bytes = randomBytes(3);
  let suffix = '';
  for (let i = 0; i < 3; i += 1) {
    suffix += CODE_ALPHABET[(bytes[i] ?? 0) % CODE_ALPHABET.length]!;
  }
  return `${prefix} ${suffix}`;
}

/** Normalize user-typed join codes by uppercasing and spacing 4+3 characters. */
export function normalizeJoinCode(code: string): string {
  const compact = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (compact.length === 7) {
    return `${compact.slice(0, 4)} ${compact.slice(4)}`;
  }
  return code.trim().toUpperCase();
}

/** Create a new campaign, GM membership, master plan slots, and pocketed fallout slots in one tx. */
export async function createCampaign(
  db: Database,
  input: { authUserId: string; displayName: string; name: string; themeKey?: DungeonThemeKey },
  publisher?: EventPublisher | null
): Promise<{ campaignId: CampaignId; memberId: MemberId; joinCode: string }> {
  const campaignId = newId<CampaignId>();
  const memberId = newId<MemberId>();
  const joinCode = generateJoinCode(input.name);
  const themeKey = input.themeKey ?? 'stronghold';

  await commit(
    db,
    async ({ tx, writeEvent }) => {
      await tx.insert(campaigns).values({
        id: campaignId,
        name: input.name,
        themeKey,
        joinCode,
      });

      await tx.insert(members).values({
        id: memberId,
        campaignId,
        authUserId: input.authUserId,
        role: 'gm',
        displayName: input.displayName,
        colour: '#7E1A14',
      });

      for (let position = 0; position < 6; position += 1) {
        await tx.insert(masterPlanSteps).values({
          id: newId(),
          campaignId,
          position,
          text: '',
          isFinalGoal: position === 5,
          completed: false,
        });
      }

      for (const kind of ['calamity', 'blowback'] as const) {
        for (const severity of ['minor', 'major'] as const) {
          for (let slotIndex = 0; slotIndex < 4; slotIndex += 1) {
            await tx.insert(pocketedFallouts).values({
              id: newId(),
              campaignId,
              kind,
              severity,
              slotIndex,
              held: false,
              note: '',
            });
          }
        }
      }

      await writeEvent(campaignId, memberId, {
        type: 'campaign.created',
        visibility: 'all',
        payload: { name: input.name, themeKey, joinCode },
      });
    },
    publisher
  );

  return { campaignId, memberId, joinCode };
}

/** Join an existing campaign by join code, reusing an existing member row if already present. */
export async function joinCampaignByCode(
  db: Database,
  input: { joinCode: string; authUserId: string; displayName: string },
  publisher?: EventPublisher | null
): Promise<{ campaignId: CampaignId; memberId: MemberId; existing: boolean } | null> {
  const normalized = normalizeJoinCode(input.joinCode);
  const found = await db.select().from(campaigns).where(eq(campaigns.joinCode, normalized));
  const campaign = found[0];
  if (!campaign) {
    return null;
  }

  const existingMember = await db
    .select()
    .from(members)
    .where(and(eq(members.campaignId, campaign.id), eq(members.authUserId, input.authUserId)));

  if (existingMember[0]) {
    return {
      campaignId: campaign.id as CampaignId,
      memberId: existingMember[0].id as MemberId,
      existing: true,
    };
  }

  const memberId = newId<MemberId>();
  await commit(
    db,
    async ({ tx, writeEvent }) => {
      await tx.insert(members).values({
        id: memberId,
        campaignId: campaign.id,
        authUserId: input.authUserId,
        role: 'player',
        displayName: input.displayName,
        colour: '#2F4A2B',
      });
      await writeEvent(campaign.id, memberId, {
        type: 'member.joined',
        visibility: 'all',
        payload: { memberId, displayName: input.displayName, role: 'player' },
      });
    },
    publisher
  );

  return { campaignId: campaign.id as CampaignId, memberId, existing: false };
}

/** Move all campaign memberships from an anonymous user id to a newly signed-in Logto user id. */
export async function transferMembershipsOnLink(
  db: Database,
  anonymousUserId: string,
  newUserId: string
): Promise<number> {
  const anonMembers = await db
    .select()
    .from(members)
    .where(eq(members.authUserId, anonymousUserId));

  let moved = 0;
  for (const row of anonMembers) {
    const existing = await db
      .select()
      .from(members)
      .where(and(eq(members.campaignId, row.campaignId), eq(members.authUserId, newUserId)));
    if (existing.length === 0) {
      await db
        .update(members)
        .set({ authUserId: newUserId })
        .where(eq(members.id, row.id));
      moved += 1;
    }
  }
  return moved;
}

/** Look up a campaign summary by join code for the /join/:code and home landing screens. */
export async function getCampaignByJoinCode(db: Database, code: string) {
  const normalized = normalizeJoinCode(code);
  const rows = await db
    .select({
      id: campaigns.id,
      name: campaigns.name,
      themeKey: campaigns.themeKey,
      dungeonTier: campaigns.dungeonTier,
      joinCode: campaigns.joinCode,
    })
    .from(campaigns)
    .where(eq(campaigns.joinCode, normalized));
  return rows[0] ?? null;
}

export type CampaignJoinPreview = NonNullable<Awaited<ReturnType<typeof getCampaignByJoinCode>>>;

/** Load campaign shell metadata, first/own character IDs, active invasion flag, and pending duty prompt. */
export async function getCampaignLayoutData(
  db: Database,
  campaignId: string,
  memberId: string | null
) {
  const [campaignRow] = await db
    .select({
      id: campaigns.id,
      name: campaigns.name,
      themeKey: campaigns.themeKey,
      dungeonTier: campaigns.dungeonTier,
      cycleNumber: campaigns.cycleNumber,
      currentCycleStep: campaigns.currentCycleStep,
      playersVoteOnRaids: campaigns.playersVoteOnRaids,
    })
    .from(campaigns)
    .where(eq(campaigns.id, campaignId));
  if (!campaignRow) {
    return null;
  }

  const [charRows, activeInvasions, pendingDuty] = await Promise.all([
    db
      .select({ id: characters.id, memberId: characters.memberId, active: characters.active })
      .from(characters)
      .where(eq(characters.campaignId, campaignId))
      .orderBy(desc(characters.active), ...characterOrder),
    db
      .select({ id: invasions.id })
      .from(invasions)
      .where(and(eq(invasions.campaignId, campaignId), eq(invasions.active, true))),
    memberId ? getPendingDutyForMember(db, campaignId, memberId) : Promise.resolve(null),
  ]);

  const ownChar = charRows.find((c) => c.active && c.memberId === memberId);

  return {
    campaign: campaignRow,
    // With nobody in play this is an archived sheet, the GM's only way back to "Return to play".
    firstCharacterId: charRows[0]?.id ?? null,
    ownCharacterId: ownChar?.id ?? null,
    hasActiveInvasion: activeInvasions.length > 0,
    pendingDutyRequestId: pendingDuty?.id ?? null,
  };
}

export type CampaignLayoutSummary = NonNullable<
  Awaited<ReturnType<typeof getCampaignLayoutData>>
>;

/** List all campaigns a user belongs to with their role and character name. */
export async function listUserCampaigns(db: Database, authUserId: string) {
  const rows = await db
    .select({
      campaignId: campaigns.id,
      name: campaigns.name,
      themeKey: campaigns.themeKey,
      dungeonTier: campaigns.dungeonTier,
      cycleNumber: campaigns.cycleNumber,
      currentCycleStep: campaigns.currentCycleStep,
      joinCode: campaigns.joinCode,
      role: members.role,
      memberId: members.id,
    })
    .from(members)
    .innerJoin(campaigns, eq(members.campaignId, campaigns.id))
    .where(eq(members.authUserId, authUserId))
    .orderBy(desc(campaigns.updatedAt));

  const memberIds = rows.map((r) => r.memberId);
  const chars =
    memberIds.length === 0
      ? []
      : await db
          .select({ memberId: characters.memberId, name: characters.name })
          .from(characters)
          .where(and(inArray(characters.memberId, memberIds), eq(characters.active, true)));
  const charByMember = new Map(chars.map((c) => [c.memberId, c]));

  return rows.map((row) => ({
    ...row,
    characterName: charByMember.get(row.memberId)?.name ?? null,
  }));
}

export type UserCampaignSummary = Awaited<ReturnType<typeof listUserCampaigns>>[number];

/** Find a user's membership in a campaign, or null if not a member. */
export async function getMemberForUser(db: Database, campaignId: string, authUserId: string) {
  const rows = await db
    .select()
    .from(members)
    .where(and(eq(members.campaignId, campaignId), eq(members.authUserId, authUserId)));
  return rows[0] ?? null;
}

export type MemberRecord = NonNullable<Awaited<ReturnType<typeof getMemberForUser>>>;
