import { ROLE } from '@wo/contracts';
import { chooseCharacterDowntime, clearCharacterDowntime, getDowntimeData } from '@wo/db';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { DowntimePage } from '@pages/DowntimePage/DowntimePage';
import type { CampaignLayoutContextData } from '~/lib/campaign-layout';
import { getAppContext, getCampaignAccess } from '~/context';
import { defineActions } from '~/lib/define-action';
import { characterIdIntentSchema, chooseDowntimeSchema } from '~/lib/route-schemas';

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
    run: async ({ input, turn }) => {
      await chooseCharacterDowntime(turn, input);
    },
  },
  'clear-downtime': {
    role: ROLE.Player,
    schema: characterIdIntentSchema,
    run: async ({ input, turn }) => {
      await clearCharacterDowntime(turn, input.characterId);
    },
  },
});

/** Route module for /c/:campaignId/downtime (WO-074). */
export default function DowntimeRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  return <DowntimePage key={data.character?.id} layout={layout} {...data} />;
}
