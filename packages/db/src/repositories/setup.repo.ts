import type { DungeonThemeKey } from '@wo/contracts';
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
import { RuleRefusedError, type CampaignTurn } from '#tx';
import { activeInCampaign } from '#repositories/character.repo';
import { generateJoinCode } from '#repositories/membership.repo';

/** Load all data required for the Campaign Setup screen (WO-060). */
export async function getSetup(db: Database, campaignId: string) {
  const [campaignRow] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId));
  if (!campaignRow) {
    return null;
  }

  const [memberRows, characterRows, planRows, themeRows, roomRows] = await Promise.all([
    db.select().from(members).where(eq(members.campaignId, campaignId)).orderBy(asc(members.createdAt)),
    db.select().from(characters).where(activeInCampaign(campaignId)),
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
  turn: CampaignTurn,
  name: string
): Promise<void> {
  await turn.lockCampaign();
  await turn.tx.update(campaigns).set({ name }).where(eq(campaigns.id, turn.campaignId));
  await turn.emit({
    type: 'gm.note_changed',
    visibility: 'gm',
    payload: { scope: 'lair_name', content: name },
  });
}

/** Update the campaign's dungeon theme key. */
export async function updateCampaignTheme(
  turn: CampaignTurn,
  themeKey: DungeonThemeKey
): Promise<void> {
  await turn.lockCampaign();
  await turn.tx.update(campaigns).set({ themeKey }).where(eq(campaigns.id, turn.campaignId));
  await turn.emit({
    type: 'campaign.theme_changed',
    visibility: 'all',
    payload: { themeKey },
  });
}

/** Update a campaign-scoped master plan step's text. */
export async function updateMasterPlanStep(
  turn: CampaignTurn,
  stepId: string,
  text: string
): Promise<void> {
  await turn.lockCampaign();
  const step = await turn.require(masterPlanSteps, stepId);
  await turn.tx.update(masterPlanSteps).set({ text }).where(eq(masterPlanSteps.id, step.id));
  await turn.emit({
    type: 'gm.note_changed',
    visibility: 'gm',
    payload: { scope: 'master_plan', content: text },
  });
}

/** Update campaign-wide rules toggles (raid voting and starting action dots). */
export async function updateCampaignSettings(
  turn: CampaignTurn,
  settings: { playersVoteOnRaids: boolean; startingActionDots: number }
): Promise<void> {
  await turn.lockCampaign();
  await turn.tx
    .update(campaigns)
    .set({
      playersVoteOnRaids: settings.playersVoteOnRaids,
      startingActionDots: settings.startingActionDots,
    })
    .where(eq(campaigns.id, turn.campaignId));
  await turn.emit({
    type: 'gm.note_changed',
    visibility: 'gm',
    payload: { scope: 'settings', content: String(settings.playersVoteOnRaids) },
  });
}

/** Rotate the campaign's invite join code and return the newly generated code. */
export async function rotateCampaignJoinCode(turn: CampaignTurn): Promise<string> {
  const { name } = await turn.lockCampaign();
  const nextCode = generateJoinCode(name);
  await turn.tx
    .update(campaigns)
    .set({ joinCode: nextCode })
    .where(eq(campaigns.id, turn.campaignId));
  await turn.emit({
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
