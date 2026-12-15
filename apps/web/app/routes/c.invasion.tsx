import { ROLE } from '@wo/contracts';
import {
  addAdventurerSlash,
  endInvasion,
  getInvasion,
  gmRollInvasionDuty,
  moveInvasion,
  requestInvasionDuty,
  rollInvasionEngagement,
  rollInvasionPathing,
  startInvasion,
} from '@wo/db';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { InvasionIdlePage } from '../components/pages/InvasionIdlePage/InvasionIdlePage';
import { InvasionPage } from '../components/pages/InvasionPage/InvasionPage';
import type { CampaignLayoutContextData } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';
import { getAppContext, getCampaignAccess } from '../context';
import { defineActions } from '../lib/define-action';
import {
  addAdventurerSlashSchema,
  emptyIntentSchema,
  gmRollInvasionDutySchema,
  invasionIdIntentSchema,
  moveInvasionSchema,
  requestInvasionDutySchema,
} from '../lib/route-schemas';

export async function loader({ params, context }: LoaderFunctionArgs) {
  const ctx = context as Readonly<RouterContextProvider>;
  const app = getAppContext(ctx);
  const access = getCampaignAccess(ctx);
  const campaignId = params.campaignId;
  if (!campaignId) {
    throw new Response('Not found', { status: 404 });
  }
  const data = await getInvasion(app.db, campaignId, access.role === ROLE.Gm);
  if (!data) {
    throw new Response('Not found', { status: 404 });
  }

  const ownerById = new Map(data.dutyOwners.map((o) => [o.memberId, o]));

  return {
    invasion: data.invasion,
    rooms: data.rooms,
    links: data.links,
    features: data.features.map((f) => {
      const owner = f.dutyMemberId ? ownerById.get(f.dutyMemberId) : null;
      return {
        id: f.id,
        roomId: f.roomId,
        kind: f.kind,
        tier: f.tier,
        description: f.description,
        dutyMemberId: f.dutyMemberId,
        dutyOwnerName: owner?.displayName ?? 'GM',
        dutyOwnerPortrait: owner?.portraitFile ?? 'pc-grizzik.png',
        timesUsedThisInvasion: f.timesUsedThisInvasion,
        tokenFile: f.tokenFile,
      };
    }),
    packs: data.packs.map((p) => ({
      id: p.id,
      name: p.name,
      roomId: p.roomId,
      tokenFile: p.tokenFile,
    })),
    adventurers: data.adventurers,
  };
}

export const action = defineActions({
  start: {
    role: ROLE.Gm,
    schema: emptyIntentSchema,
    run: async ({ commitCtx, campaignId, access }) => {
      await startInvasion(commitCtx, campaignId, access.memberId);
    },
  },
  'pathing-roll': {
    role: ROLE.Gm,
    schema: invasionIdIntentSchema,
    run: async ({ input, app, commitCtx, campaignId, access }) => {
      await rollInvasionPathing(commitCtx, campaignId, access.memberId, input.invasionId, app.roll);
    },
  },
  move: {
    role: ROLE.Gm,
    schema: moveInvasionSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await moveInvasion(commitCtx, campaignId, access.memberId, input);
    },
  },
  'request-duty': {
    role: ROLE.Gm,
    schema: requestInvasionDutySchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await requestInvasionDuty(commitCtx, campaignId, access.memberId, input);
    },
  },
  'gm-roll-duty': {
    role: ROLE.Gm,
    schema: gmRollInvasionDutySchema,
    run: async ({ input, app, commitCtx, campaignId, access }) => {
      await gmRollInvasionDuty(commitCtx, campaignId, access.memberId, input, app.roll);
    },
  },
  'add-slash': {
    role: ROLE.Gm,
    schema: addAdventurerSlashSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await addAdventurerSlash(commitCtx, campaignId, access.memberId, input);
    },
  },
  'engagement-roll': {
    role: ROLE.Gm,
    schema: invasionIdIntentSchema,
    run: async ({ input, app, commitCtx, campaignId, access }) => {
      await rollInvasionEngagement(
        commitCtx,
        campaignId,
        access.memberId,
        input.invasionId,
        app.roll
      );
    },
  },
  end: {
    role: ROLE.Gm,
    schema: invasionIdIntentSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await endInvasion(commitCtx, campaignId, access.memberId, input.invasionId);
    },
  },
});

/** Route module for /c/:campaignId/invasion (WO-065). */
export default function InvasionRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  if (!data.invasion) {
    return <InvasionIdlePage layout={layout} />;
  }
  return <InvasionPage layout={layout} {...data} invasion={data.invasion} />;
}
