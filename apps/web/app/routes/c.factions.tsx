import { ROLE } from '@wo/contracts';
import { addFaction, getFactions, rollAllFactions, tickCampaignClock } from '@wo/db';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { FactionsPage } from '../components/pages/FactionsPage/FactionsPage';
import type { CampaignLayoutContextData } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';
import { getAppContext, getCampaignAccess } from '../context';
import { defineActions } from '../lib/define-action';
import {
  addFactionSchema,
  clockIdIntentSchema,
  emptyIntentSchema,
} from '../lib/route-schemas';

export async function loader({ params, context }: LoaderFunctionArgs) {
  const ctx = context as Readonly<RouterContextProvider>;
  const app = getAppContext(ctx);
  const access = getCampaignAccess(ctx);
  const campaignId = params.campaignId;
  if (!campaignId) {
    throw new Response('Not found', { status: 404 });
  }
  const data = await getFactions(app.db, campaignId, access.role === ROLE.Gm);
  if (!data) {
    throw new Response('Not found', { status: 404 });
  }
  return { factions: data.factions };
}

export const action = defineActions({
  'add-faction': {
    role: ROLE.Gm,
    schema: addFactionSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await addFaction(commitCtx, campaignId, access.memberId, input);
    },
  },
  'roll-all': {
    role: ROLE.Gm,
    schema: emptyIntentSchema,
    run: async ({ app, commitCtx, campaignId, access }) => {
      await rollAllFactions(commitCtx, campaignId, access.memberId, app.roll);
    },
  },
  'tick-clock': {
    role: ROLE.Gm,
    schema: clockIdIntentSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await tickCampaignClock(commitCtx, campaignId, access.memberId, input.clockId);
    },
  },
});

/** Route module for /c/:campaignId/factions (WO-066). */
export default function FactionsRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  return <FactionsPage layout={layout} {...data} />;
}
