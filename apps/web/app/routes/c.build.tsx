import { ROLE } from '@wo/contracts';
import { createCharacter, getBuildWizardData, getActiveCharacterForMember } from '@wo/db';
import type { CallingKey } from '@wo/rules';
import {
  redirect,
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { BuildPage } from '@pages/BuildPage/BuildPage';
import type { CampaignLayoutContextData } from '~/lib/campaign-layout';
import { getAppContext, getCampaignAccess } from '~/context';
import { defineActions } from '~/lib/define-action';
import { createCharacterSchema } from '~/lib/route-schemas';

export async function loader({ params, context }: LoaderFunctionArgs) {
  const ctx = context as Readonly<RouterContextProvider>;
  const app = getAppContext(ctx);
  const { memberId } = getCampaignAccess(ctx);
  const campaignId = params.campaignId;
  if (!campaignId) {
    throw new Response('Not found', { status: 404 });
  }
  if (memberId && (await getActiveCharacterForMember(app.db, campaignId, memberId))) {
    throw redirect(`/c/${campaignId}/me`);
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
    run: async ({ input, turn }) => {
      await createCharacter(turn, {
        callingKey: input.callingKey as CallingKey,
        name: input.name,
        race: input.race,
        look: input.look,
        impulse: input.impulse,
        revelry: input.revelry,
        vileFriend: input.vileFriend,
        actionRatings: input.ratingsJson,
      });
      return redirect(`/c/${turn.campaignId}/me`);
    },
  },
});

/** Route module for /c/:campaignId/build (WO-070). */
export default function BuildRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  return <BuildPage layout={layout} {...data} />;
}
