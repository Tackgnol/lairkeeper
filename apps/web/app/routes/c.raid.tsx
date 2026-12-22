import { ROLE } from '@wo/contracts';
import {
  getRaidBoard,
  RAID_DEFAULTS,
  refRaidGoalDataSchema,
  resolveRaid,
  updateRaidPlan,
} from '@wo/db';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { RaidPage } from '@pages/RaidPage/RaidPage';
import type { CampaignLayoutContextData } from '~/lib/campaign-layout';
import { getAppContext } from '~/context';
import { defineActions } from '~/lib/define-action';
import { mapRaidBoardView } from '~/lib/raid-board';
import {
  emptyIntentSchema,
  resolveRaidSchema,
  setRaidGoalSchema,
  setRaidGoodLootSchema,
  setRaidKindSchema,
  setRaidPlanSchema,
  setRaidTargetSchema,
} from '~/lib/route-schemas';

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
  const plan = board.openRaid ?? RAID_DEFAULTS;

  return {
    raid: {
      id: board.openRaid?.id ?? null,
      kind: plan.kind,
      targetFactionId: plan.targetFactionId,
      goal: plan.goal,
      planKey: plan.planKey,
      goodLootSources: plan.goodLootSources,
      setupReady: board.setupReady,
      hasSetOut: board.openRaid?.status === 'active',
    },
    factions: view.factions,
    plans: view.plans,
    goals: board.goals.map((g) => refRaidGoalDataSchema.parse(g.data).label),
    voteSummary: view.voteSummary,
  };
}

export const action = defineActions({
  'set-kind': {
    role: ROLE.Gm,
    schema: setRaidKindSchema,
    run: async ({ input, turn }) => {
      await updateRaidPlan(turn, { kind: input.kind });
    },
  },
  'set-target': {
    role: ROLE.Gm,
    schema: setRaidTargetSchema,
    run: async ({ input, turn }) => {
      await updateRaidPlan(turn, { targetFactionId: input.targetFactionId });
    },
  },
  'set-goal': {
    role: ROLE.Gm,
    schema: setRaidGoalSchema,
    run: async ({ input, turn }) => {
      await updateRaidPlan(turn, { goal: input.goal });
    },
  },
  'set-plan': {
    role: ROLE.Gm,
    schema: setRaidPlanSchema,
    run: async ({ input, turn }) => {
      await updateRaidPlan(turn, { planKey: input.planKey });
    },
  },
  'set-good-loot': {
    role: ROLE.Gm,
    schema: setRaidGoodLootSchema,
    run: async ({ input, turn }) => {
      await updateRaidPlan(turn, { goodLootSources: input.goodLootSources });
    },
  },
  'set-out': {
    role: ROLE.Gm,
    schema: emptyIntentSchema,
    run: async ({ turn }) => {
      await updateRaidPlan(turn, { status: 'active' });
    },
  },
  'resolve-raid': {
    role: ROLE.Gm,
    schema: resolveRaidSchema,
    run: async ({ input, turn }) => {
      await resolveRaid(turn, input);
    },
  },
});

/** Route module for /c/:campaignId/raid (WO-063). */
export default function RaidRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  return <RaidPage layout={layout} {...data} />;
}
