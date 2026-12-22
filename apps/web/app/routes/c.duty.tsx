import { ROLE } from '@wo/contracts';
import { getDutyRequestDetail, playerRollInvasionDuty } from '@wo/db';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { DutyPage } from '@pages/DutyPage/DutyPage';
import type { CampaignLayoutContextData } from '~/lib/campaign-layout';
import { getAppContext, getCampaignAccess } from '~/context';
import { defineActions } from '~/lib/define-action';
import { rollDutySchema } from '~/lib/route-schemas';

export async function loader({ params, context }: LoaderFunctionArgs) {
  const ctx = context as Readonly<RouterContextProvider>;
  const app = getAppContext(ctx);
  const { campaignId, requestId } = params;
  if (!campaignId || !requestId) {
    throw new Response('Not found', { status: 404 });
  }

  const detail = await getDutyRequestDetail(
    app.db,
    campaignId,
    requestId,
    getCampaignAccess(ctx)
  );
  if (!detail) {
    throw new Response('Not found', { status: 404 });
  }
  return detail;
}

export const action = defineActions({
  'roll-duty': {
    role: ROLE.Player,
    schema: rollDutySchema,
    run: async ({ input, app, turn, params }) => {
      await playerRollInvasionDuty(
        turn,
        { requestId: params.requestId ?? '', mode: input.mode },
        app.roll
      );
    },
  },
});

/** Route module for /c/:campaignId/duty/:requestId (WO-073). */
export default function DutyRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  return <DutyPage layout={layout} {...data} />;
}
