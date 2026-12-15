import { ROLE } from '@wo/contracts';
import { createCharacter, getBuildWizardData } from '@wo/db';
import type { CallingKey } from '@wo/rules';
import {
  redirect,
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { BuildPhonePage } from '../components/pages/BuildPhonePage/BuildPhonePage';
import type { CampaignLayoutContextData } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';
import { getAppContext } from '../context';
import { defineActions } from '../lib/define-action';
import { createCharacterSchema } from '../lib/route-schemas';

export async function loader({ params, context }: LoaderFunctionArgs) {
  const app = getAppContext(context as Readonly<RouterContextProvider>);
  const campaignId = params.campaignId;
  if (!campaignId) {
    throw new Response('Not found', { status: 404 });
  }
  const data = await getBuildWizardData(app.db, campaignId);
  if (!data) {
    throw new Response('Not found', { status: 404 });
  }
  return data;
}

export const action = defineActions({
  'create-character': {
    role: ROLE.Player,
    schema: createCharacterSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      const actionRatings = JSON.parse(input.ratingsJson) as Record<string, number>;
      await createCharacter(commitCtx, campaignId, access.memberId!, {
        callingKey: input.callingKey as CallingKey,
        name: input.name,
        race: input.race,
        look: input.look,
        impulse: input.impulse,
        revelry: input.revelry,
        vileFriend: input.vileFriend,
        actionRatings,
      });
      throw redirect(`/c/${campaignId}/me`);
    },
  },
});

/** Route module for /c/:campaignId/build (WO-070). */
export default function BuildRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  return <BuildPhonePage layout={layout} {...data} />;
}
