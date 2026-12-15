import { ROLE } from '@wo/contracts';
import {
  getFallout,
  pocketFallout,
  recordFalloutOutcome,
  rollFallout,
  rollFalloutRandomTable,
  saveFalloutReview,
} from '@wo/db';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { FalloutPage } from '../components/pages/FalloutPage/FalloutPage';
import type { CampaignLayoutContextData } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';
import { getAppContext, getCampaignAccess } from '../context';
import { defineActions } from '../lib/define-action';
import {
  pocketFalloutSchema,
  recordFalloutOutcomeSchema,
  rollFalloutSchema,
  rollRandomTableSchema,
  setFalloutReviewSchema,
} from '../lib/route-schemas';

export async function loader({ params, context }: LoaderFunctionArgs) {
  const ctx = context as Readonly<RouterContextProvider>;
  const app = getAppContext(ctx);
  const access = getCampaignAccess(ctx);
  const campaignId = params.campaignId;
  if (!campaignId) {
    throw new Response('Not found', { status: 404 });
  }
  const data = await getFallout(app.db, campaignId, access.role === ROLE.Gm);
  if (!data) {
    throw new Response('Not found', { status: 404 });
  }
  const held = data.pocketed.filter((p) => p.held);

  return {
    calamity: data.calamity,
    blowback: data.blowback,
    pocketedCounts: {
      minorCalamity: held.filter((p) => p.kind === 'calamity' && p.severity === 'minor').length,
      majorCalamity: held.filter((p) => p.kind === 'calamity' && p.severity === 'major').length,
      minorBlowback: held.filter((p) => p.kind === 'blowback' && p.severity === 'minor').length,
      majorBlowback: held.filter((p) => p.kind === 'blowback' && p.severity === 'major').length,
    },
  };
}

export const action = defineActions({
  'set-review': {
    role: ROLE.Gm,
    schema: setFalloutReviewSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await saveFalloutReview(commitCtx, campaignId, access.memberId, {
        kind: input.kind,
        answers: input.answersJson
          ? (JSON.parse(input.answersJson) as Record<string, boolean>)
          : undefined,
        reviewTier: input.reviewTier,
      });
    },
  },
  'roll-fallout': {
    role: ROLE.Gm,
    schema: rollFalloutSchema,
    run: async ({ input, app, commitCtx, campaignId, access }) => {
      await rollFallout(commitCtx, campaignId, access.memberId, input, app.roll);
    },
  },
  'record-outcome': {
    role: ROLE.Gm,
    schema: recordFalloutOutcomeSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await recordFalloutOutcome(commitCtx, campaignId, access.memberId, input);
    },
  },
  pocket: {
    role: ROLE.Gm,
    schema: pocketFalloutSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await pocketFallout(commitCtx, campaignId, access.memberId, input);
    },
  },
  'roll-random-table': {
    role: ROLE.Gm,
    schema: rollRandomTableSchema,
    run: async ({ input, app, commitCtx, campaignId, access }) => {
      await rollFalloutRandomTable(commitCtx, campaignId, access.memberId, input.kind, app.roll);
    },
  },
});

/** Route module for /c/:campaignId/fallout (WO-064). */
export default function FalloutRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  return <FalloutPage layout={layout} {...data} />;
}
