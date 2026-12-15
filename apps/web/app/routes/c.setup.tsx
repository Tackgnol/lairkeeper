import { ROLE, themeTokensFor } from '@wo/contracts';
import {
  beginCampaignCycle,
  getSetup,
  refRoomDataSchema,
  refThemeDataSchema,
  rotateCampaignJoinCode,
  updateCampaignName,
  updateCampaignSettings,
  updateCampaignTheme,
  updateMasterPlanStep,
} from '@wo/db';
import {
  redirect,
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { SetupPage } from '../components/pages/SetupPage/SetupPage';
import type { CampaignLayoutContextData } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';
import { getAppContext } from '../context';
import { defineActions } from '../lib/define-action';
import {
  emptyIntentSchema,
  setCampaignNameSchema,
  setCampaignSettingsSchema,
  setCampaignThemeSchema,
  setMasterPlanStepSchema,
} from '../lib/route-schemas';

export async function loader({ params, context }: LoaderFunctionArgs) {
  const app = getAppContext(context as Readonly<RouterContextProvider>);
  const campaignId = params.campaignId;
  if (!campaignId) {
    throw new Response('Not found', { status: 404 });
  }
  const setup = await getSetup(app.db, campaignId);
  if (!setup) {
    throw new Response('Not found', { status: 404 });
  }

  return {
    joinCode: setup.campaign.joinCode,
    playersVoteOnRaids: setup.campaign.playersVoteOnRaids,
    startingActionDots: setup.campaign.startingActionDots,
    themes: setup.themes.map((th) => {
      const data = refThemeDataSchema.parse(th.data);
      return {
        key: th.key,
        name: data.name,
        tagline: th.tagline,
        coreName: data.core.name,
        roomNames: setup.themeRooms
          .filter((r) => r.themeKey === th.key)
          .map((r) => refRoomDataSchema.parse(r.data).name),
        tokens: [...themeTokensFor(th.key)],
      };
    }),
    masterPlan: setup.masterPlan,
    roster: setup.roster.map((entry) => ({
      memberId: entry.member.id,
      displayName: entry.member.displayName,
      role: entry.member.role,
      character: entry.character
        ? {
            id: entry.character.id,
            name: entry.character.name,
            race: entry.character.race,
            callingKey: entry.character.callingKey,
            portraitFile: entry.character.portraitFile,
          }
        : null,
    })),
  };
}

export const action = defineActions({
  'set-name': {
    role: ROLE.Gm,
    schema: setCampaignNameSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await updateCampaignName(commitCtx, campaignId, access.memberId, input.name);
    },
  },
  'set-theme': {
    role: ROLE.Gm,
    schema: setCampaignThemeSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await updateCampaignTheme(commitCtx, campaignId, access.memberId, input.themeKey);
    },
  },
  'set-plan-step': {
    role: ROLE.Gm,
    schema: setMasterPlanStepSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await updateMasterPlanStep(commitCtx, campaignId, access.memberId, input.stepId, input.text);
    },
  },
  'set-settings': {
    role: ROLE.Gm,
    schema: setCampaignSettingsSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await updateCampaignSettings(commitCtx, campaignId, access.memberId, {
        playersVoteOnRaids: input.playersVoteOnRaids === 'true',
        startingActionDots: input.startingActionDots,
      });
    },
  },
  'rotate-code': {
    role: ROLE.Gm,
    schema: emptyIntentSchema,
    run: async ({ commitCtx, campaignId, access }) => {
      await rotateCampaignJoinCode(commitCtx, campaignId, access.memberId);
    },
  },
  'begin-cycle': {
    role: ROLE.Gm,
    schema: emptyIntentSchema,
    run: async ({ commitCtx, campaignId, access }) => {
      await beginCampaignCycle(commitCtx, campaignId, access.memberId);
      throw redirect(`/c/${campaignId}/cycle`);
    },
  },
});

/** Route module for /c/:campaignId/setup (WO-060). */
export default function SetupRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  return <SetupPage layout={layout} {...data} />;
}
