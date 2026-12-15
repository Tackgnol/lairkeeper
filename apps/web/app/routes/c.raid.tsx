import { ROLE } from '@wo/contracts';
import { getRaidBoard, refRaidGoalDataSchema, resolveRaid, updateRaidPlan } from '@wo/db';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { RaidPage } from '../components/pages/RaidPage/RaidPage';
import type { CampaignLayoutContextData } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';
import { getAppContext } from '../context';
import { defineActions } from '../lib/define-action';
import { mapRaidBoardView } from '../lib/raid-board';
import {
  emptyIntentSchema,
  resolveRaidSchema,
  setRaidGoalSchema,
  setRaidGoodLootSchema,
  setRaidPlanSchema,
  setRaidTargetSchema,
} from '../lib/route-schemas';

export async function loader({ params, context }: LoaderFunctionArgs) {
  const app = getAppContext(context as Readonly<RouterContextProvider>);
  const campaignId = params.campaignId;
  if (!campaignId) {
    throw new Response('Not found', { status: 404 });
  }
  const board = await getRaidBoard(app.db, campaignId);
  if (!board) {
    throw new Response('Not found', { status: 404 });
  }

  const view = mapRaidBoardView(board);

  return {
    raid: board.raid
      ? {
          id: board.raid.id,
          targetFactionId: board.raid.targetFactionId,
          goal: board.raid.goal,
          planKey: board.raid.planKey,
          goodLootSources: board.raid.goodLootSources,
          status: board.raid.status,
          setupCompleted: board.raid.setupCompleted,
        }
      : null,
    factions: view.factions,
    plans: view.plans,
    goals: board.goals.map((g) => refRaidGoalDataSchema.parse(g.data).label),
    voteSummary: view.voteSummary,
  };
}

export const action = defineActions({
  'set-target': {
    role: ROLE.Gm,
    schema: setRaidTargetSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await updateRaidPlan(commitCtx, campaignId, access.memberId, {
        targetFactionId: input.targetFactionId,
      });
    },
  },
  'set-goal': {
    role: ROLE.Gm,
    schema: setRaidGoalSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await updateRaidPlan(commitCtx, campaignId, access.memberId, { goal: input.goal });
    },
  },
  'set-plan': {
    role: ROLE.Gm,
    schema: setRaidPlanSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await updateRaidPlan(commitCtx, campaignId, access.memberId, { planKey: input.planKey });
    },
  },
  'set-good-loot': {
    role: ROLE.Gm,
    schema: setRaidGoodLootSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await updateRaidPlan(commitCtx, campaignId, access.memberId, {
        goodLootSources: input.goodLootSources,
      });
    },
  },
  'set-out': {
    role: ROLE.Gm,
    schema: emptyIntentSchema,
    run: async ({ commitCtx, campaignId, access }) => {
      await updateRaidPlan(commitCtx, campaignId, access.memberId, { status: 'active' });
    },
  },
  'resolve-raid': {
    role: ROLE.Gm,
    schema: resolveRaidSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await resolveRaid(commitCtx, campaignId, access.memberId, input);
    },
  },
});

/** Route module for /c/:campaignId/raid (WO-063). */
export default function RaidRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  return <RaidPage layout={layout} {...data} />;
}
