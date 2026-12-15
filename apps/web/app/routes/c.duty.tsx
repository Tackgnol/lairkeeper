import { ROLE } from '@wo/contracts';
import { getDutyRequestDetail, playerRollInvasionDuty } from '@wo/db';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { DutyPhonePage } from '../components/pages/DutyPhonePage/DutyPhonePage';
import type { CampaignLayoutContextData } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';
import { getAppContext } from '../context';
import { defineActions } from '../lib/define-action';
import { rollDutySchema } from '../lib/route-schemas';

export async function loader({ params, context }: LoaderFunctionArgs) {
  const app = getAppContext(context as Readonly<RouterContextProvider>);
  const { campaignId, requestId } = params;
  if (!campaignId || !requestId) {
    throw new Response('Not found', { status: 404 });
  }

  const detail = await getDutyRequestDetail(app.db, campaignId, requestId);
  if (!detail) {
    throw new Response('Not found', { status: 404 });
  }
  return detail;
}

export const action = defineActions({
  'roll-duty': {
    role: ROLE.Player,
    schema: rollDutySchema,
    run: async ({ input, app, commitCtx, campaignId, access, params }) => {
      const requestId = params.requestId;
      if (!requestId) {
        return;
      }
      await playerRollInvasionDuty(
        commitCtx,
        campaignId,
        { memberId: access.memberId, displayName: access.displayName },
        { requestId, mode: input.mode },
        app.roll
      );
    },
  },
});

/** Route module for /c/:campaignId/duty/:requestId (WO-073). */
export default function DutyRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  return <DutyPhonePage layout={layout} {...data} />;
}
