import { and, asc, eq } from 'drizzle-orm';
import type { Database } from '#client';
import {
  campaignEvents,
  campaigns,
  characters,
  masterPlanSteps,
  members,
  refDungeonThemes,
  refRooms,
} from '#schema';
import { RuleRefusedError, type CampaignTurn, type CommitContext } from '#tx';
import { generateJoinCode } from '#repositories/membership.repo';

/** Load all data required for the Campaign Setup screen (WO-060). */
export async function getSetup(db: Database, campaignId: string) {
  const [campaignRow] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId));
  if (!campaignRow) {
    return null;
  }

  const [memberRows, characterRows, planRows, themeRows, roomRows] = await Promise.all([
    db.select().from(members).where(eq(members.campaignId, campaignId)).orderBy(asc(members.createdAt)),
    db.select().from(characters).where(eq(characters.campaignId, campaignId)),
    db
      .select()
      .from(masterPlanSteps)
      .where(eq(masterPlanSteps.campaignId, campaignId))
      .orderBy(asc(masterPlanSteps.position)),
    db.select().from(refDungeonThemes).orderBy(asc(refDungeonThemes.key)),
    db.select().from(refRooms).orderBy(asc(refRooms.key)),
  ]);

  const charByMember = new Map(characterRows.map((c) => [c.memberId, c]));

  return {
    campaign: campaignRow,
    roster: memberRows.map((member) => ({
      member,
      character: charByMember.get(member.id) ?? null,
    })),
    masterPlan: planRows,
    themes: themeRows,
    themeRooms: roomRows.filter((r) => r.themeKey !== null),
  };
}

export type SetupScreenData = NonNullable<Awaited<ReturnType<typeof getSetup>>>;

/** Update the campaign's lair name and record a GM audit event. */
export async function updateCampaignName(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  name: string
): Promise<void> {
  await commitCtx.tx.update(campaigns).set({ name }).where(eq(campaigns.id, campaignId));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'gm.note_changed',
    visibility: 'gm',
    payload: { scope: 'lair_name', content: name },
  });
}

/** Update the campaign's dungeon theme key. */
export async function updateCampaignTheme(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  themeKey: 'enclave' | 'forge' | 'hideout' | 'stronghold' | 'temple'
): Promise<void> {
  await commitCtx.tx.update(campaigns).set({ themeKey }).where(eq(campaigns.id, campaignId));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'dungeon.tier_changed',
    visibility: 'all',
    payload: { tier: 0 },
  });
}

/** Update a campaign-scoped master plan step's text. */
export async function updateMasterPlanStep(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  stepId: string,
  text: string
): Promise<void> {
  await commitCtx.tx
    .update(masterPlanSteps)
    .set({ text })
    .where(and(eq(masterPlanSteps.id, stepId), eq(masterPlanSteps.campaignId, campaignId)));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'gm.note_changed',
    visibility: 'gm',
    payload: { scope: 'master_plan', content: text },
  });
}

/** Update campaign-wide rules toggles (raid voting and starting action dots). */
export async function updateCampaignSettings(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null,
  settings: { playersVoteOnRaids: boolean; startingActionDots: number }
): Promise<void> {
  await commitCtx.tx
    .update(campaigns)
    .set({
      playersVoteOnRaids: settings.playersVoteOnRaids,
      startingActionDots: settings.startingActionDots,
    })
    .where(eq(campaigns.id, campaignId));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'gm.note_changed',
    visibility: 'gm',
    payload: { scope: 'settings', content: String(settings.playersVoteOnRaids) },
  });
}

/** Rotate the campaign's invite join code and return the newly generated code. */
export async function rotateCampaignJoinCode(
  commitCtx: CommitContext,
  campaignId: string,
  actorMemberId: string | null
): Promise<string> {
  const [camp] = await commitCtx.tx
    .select({ name: campaigns.name })
    .from(campaigns)
    .where(eq(campaigns.id, campaignId));
  const nextCode = generateJoinCode(camp?.name ?? 'LAIR');
  await commitCtx.tx
    .update(campaigns)
    .set({ joinCode: nextCode })
    .where(eq(campaigns.id, campaignId));
  await commitCtx.writeEvent(campaignId, actorMemberId, {
    type: 'gm.note_changed',
    visibility: 'gm',
    payload: { scope: 'join_code', content: nextCode },
  });
  return nextCode;
}

/** Start Cycle 1 step 0 and initialize every party member's starting dark hearts and gold. */
export async function beginCampaignCycle(turn: CampaignTurn): Promise<void> {
  const campaign = await turn.lockCampaign();
  const [begun] = await turn.tx
    .select({ id: campaignEvents.id })
    .from(campaignEvents)
    .where(
      and(
        eq(campaignEvents.campaignId, turn.campaignId),
        eq(campaignEvents.type, 'cycle.step_advanced')
      )
    )
    .limit(1);
  if (begun || campaign.cycleNumber !== 1 || campaign.currentCycleStep !== 0) {
    throw new RuleRefusedError('cycleAlreadyBegun', 'form', 'The first cycle has already begun');
  }
  await turn.tx
    .update(characters)
    .set({ hearts: 2, gold: 1 })
    .where(eq(characters.campaignId, turn.campaignId));
  await turn.emit({
    type: 'cycle.step_advanced',
    visibility: 'all',
    payload: { cycleNumber: 1, step: 0 },
  });
}
