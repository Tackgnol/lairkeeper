import { ROLE } from '@wo/contracts';
import { chooseCharacterDowntime, clearCharacterDowntime, getDowntimeData } from '@wo/db';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { DowntimePhonePage } from '../components/pages/DowntimePhonePage/DowntimePhonePage';
import type { CampaignLayoutContextData } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';
import { getAppContext, getCampaignAccess } from '../context';
import { defineActions } from '../lib/define-action';
import { chooseDowntimeSchema, emptyIntentSchema } from '../lib/route-schemas';

export async function loader({ params, context }: LoaderFunctionArgs) {
  const ctx = context as Readonly<RouterContextProvider>;
  const app = getAppContext(ctx);
  const access = getCampaignAccess(ctx);
  const campaignId = params.campaignId;
  if (!campaignId) {
    throw new Response('Not found', { status: 404 });
  }
  return getDowntimeData(app.db, campaignId, access);
}

export const action = defineActions({
  'choose-downtime': {
    role: ROLE.Player,
    schema: chooseDowntimeSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await chooseCharacterDowntime(commitCtx, campaignId, access, input);
    },
  },
  'clear-downtime': {
    role: ROLE.Player,
    schema: emptyIntentSchema,
    run: async ({ commitCtx, campaignId, access }) => {
      await clearCharacterDowntime(commitCtx, campaignId, access);
    },
  },
});

/** Route module for /c/:campaignId/downtime (WO-074). */
export default function DowntimeRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  return <DowntimePhonePage layout={layout} {...data} />;
}
