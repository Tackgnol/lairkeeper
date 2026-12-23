import { ROLE } from '@wo/contracts';
import {
  answerCalamityQuestion,
  getFallout,
  pocketFallout,
  recordFalloutOutcome,
  reviewBlowback,
  rollFallout,
  rollFalloutRandomTable,
} from '@wo/db';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { FalloutPage } from '@pages/FalloutPage/FalloutPage';
import type { CampaignLayoutContextData } from '~/lib/campaign-layout';
import { getAppContext, getCampaignAccess } from '~/context';
import { defineActions } from '~/lib/define-action';
import {
  answerCalamitySchema,
  falloutKindIntentSchema,
  recordFalloutOutcomeSchema,
  reviewBlowbackSchema,
  rollFalloutSchema,
} from '~/lib/route-schemas';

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
  'answer-calamity': {
    role: ROLE.Gm,
    schema: answerCalamitySchema,
    run: async ({ input, turn }) => {
      await answerCalamityQuestion(turn, {
        questionKey: input.questionKey,
        isNo: input.isNo === 'true',
      });
    },
  },
  'review-blowback': {
    role: ROLE.Gm,
    schema: reviewBlowbackSchema,
    run: async ({ input, turn }) => {
      await reviewBlowback(turn, input.reviewTier);
    },
  },
  'roll-fallout': {
    role: ROLE.Gm,
    schema: rollFalloutSchema,
    run: async ({ input, app, turn }) => {
      await rollFallout(turn, input, app.roll);
    },
  },
  'record-outcome': {
    role: ROLE.Gm,
    schema: recordFalloutOutcomeSchema,
    run: async ({ input, turn }) => {
      await recordFalloutOutcome(turn, input);
    },
  },
  pocket: {
    role: ROLE.Gm,
    schema: falloutKindIntentSchema,
    run: async ({ input, turn }) => {
      await pocketFallout(turn, input.kind);
    },
  },
  'roll-random-table': {
    role: ROLE.Gm,
    schema: falloutKindIntentSchema,
    run: async ({ input, app, turn }) => {
      await rollFalloutRandomTable(turn, input.kind, app.roll);
    },
  },
});

/** Route module for /c/:campaignId/fallout (WO-064). */
export default function FalloutRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  return <FalloutPage layout={layout} {...data} />;
}
