import { ROLE, type RollResult } from '@wo/contracts';
import {
  advanceCampaignCycleStep,
  getCycle,
  revertCampaignCycleStep,
  rollCampaignImps,
} from '@wo/db';
import {
  useActionData,
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { CyclePage } from '../components/pages/CyclePage/CyclePage';
import type { CampaignLayoutContextData } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';
import { getAppContext, getCampaignAccess } from '../context';
import { defineActions } from '../lib/define-action';
import { emptyIntentSchema } from '../lib/route-schemas';

export async function loader({ params, context }: LoaderFunctionArgs) {
  const ctx = context as Readonly<RouterContextProvider>;
  const app = getAppContext(ctx);
  const access = getCampaignAccess(ctx);
  const campaignId = params.campaignId;
  if (!campaignId) {
    throw new Response('Not found', { status: 404 });
  }

  const data = await getCycle(app.db, campaignId, access.role === ROLE.Gm);
  if (!data) {
    throw new Response('Not found', { status: 404 });
  }

  const nonFinalPlan = data.masterPlan.filter((p) => !p.isFinalGoal);
  const held = data.pocketed.filter((p) => p.held);

  return {
    hoardGold: data.campaign.hoardGold,
    impsTrait: data.campaign.impsTrait,
    impsDowntimeDetail: data.campaign.impsDowntimeDetail,
    lastRecoverySummary: data.campaign.lastRecoverySummary,
    characters: data.characters.map((ch) => ({
      id: ch.id,
      name: ch.name,
      race: ch.race,
      callingKey: ch.callingKey,
      portraitFile: ch.portraitFile,
      raceTokenFile: ch.raceTokenFile,
      downtimeActivity: ch.downtimeActivity,
      downtimeDetail: ch.downtimeDetail,
      downtimeDone: ch.downtimeDone,
    })),
    clocks: data.clocks.slice(0, 6).map((c) => ({
      id: c.id,
      name: c.name,
      subtitle: c.subtitle,
      size: c.size,
      filled: c.filled,
      gmOnly: c.gmOnly,
      iconFile: c.iconFile,
    })),
    masterPlanCompleted: nonFinalPlan.filter((p) => p.completed).length,
    masterPlanTotal: Math.max(nonFinalPlan.length, 5),
    pocketedCounts: {
      minorBlowback: held.filter((p) => p.kind === 'blowback' && p.severity === 'minor').length,
      majorBlowback: held.filter((p) => p.kind === 'blowback' && p.severity === 'major').length,
      minorCalamity: held.filter((p) => p.kind === 'calamity' && p.severity === 'minor').length,
      majorCalamity: held.filter((p) => p.kind === 'calamity' && p.severity === 'major').length,
    },
  };
}

export const action = defineActions({
  'advance-step': {
    role: ROLE.Gm,
    schema: emptyIntentSchema,
    run: async ({ commitCtx, campaignId, access }) => {
      await advanceCampaignCycleStep(commitCtx, campaignId, access.memberId);
    },
  },
  'revert-step': {
    role: ROLE.Gm,
    schema: emptyIntentSchema,
    run: async ({ commitCtx, campaignId, access }) => {
      await revertCampaignCycleStep(commitCtx, campaignId, access.memberId);
    },
  },
  'roll-imps': {
    role: ROLE.Gm,
    schema: emptyIntentSchema,
    run: async ({ app, commitCtx, campaignId, access }) => {
      const impsRoll = await rollCampaignImps(commitCtx, campaignId, access.memberId, app.roll);
      return { impsRoll };
    },
  },
});

/** Route module for /c/:campaignId/cycle (WO-061). */
export default function CycleRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const lastImpsRoll =
    actionData && actionData.ok && 'data' in actionData && actionData.data
      ? ((actionData.data as { impsRoll?: RollResult }).impsRoll ?? null)
      : null;

  return <CyclePage layout={layout} {...data} lastImpsRoll={lastImpsRoll} />;
}
