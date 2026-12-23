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
import { InvasionIdlePage } from '@pages/InvasionIdlePage/InvasionIdlePage';
import { InvasionPage } from '@pages/InvasionPage/InvasionPage';
import type { CampaignLayoutContextData } from '~/lib/campaign-layout';
import { getAppContext, getCampaignAccess } from '~/context';
import { defineActions } from '~/lib/define-action';
import {
  addAdventurerSlashSchema,
  emptyIntentSchema,
  gmRollDutySchema,
  invasionDutySchema,
  invasionIdIntentSchema,
  moveInvasionSchema,
} from '~/lib/route-schemas';

export async function loader({ params, context }: LoaderFunctionArgs) {
  const ctx = context as Readonly<RouterContextProvider>;
  const app = getAppContext(ctx);
  const access = getCampaignAccess(ctx);
  const campaignId = params.campaignId;
  if (!campaignId) {
    throw new Response('Not found', { status: 404 });
  }
  const data = await getInvasion(app.db, campaignId, access);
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
        pool: f.pool,
        usedBefore: f.usedBefore,
        waitingRequestId: f.waitingRequestId,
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
    run: async ({ turn }) => {
      await startInvasion(turn);
    },
  },
  'pathing-roll': {
    role: ROLE.Gm,
    schema: invasionIdIntentSchema,
    run: async ({ input, app, turn }) => {
      await rollInvasionPathing(turn, input.invasionId, app.roll);
    },
  },
  move: {
    role: ROLE.Gm,
    schema: moveInvasionSchema,
    run: async ({ input, turn }) => {
      await moveInvasion(turn, input);
    },
  },
  'request-duty': {
    role: ROLE.Gm,
    schema: invasionDutySchema,
    run: async ({ input, turn }) => {
      await requestInvasionDuty(turn, input);
    },
  },
  'gm-roll-duty': {
    role: ROLE.Gm,
    schema: gmRollDutySchema,
    run: async ({ input, app, turn }) => {
      await gmRollInvasionDuty(turn, input, app.roll);
    },
  },
  'add-slash': {
    role: ROLE.Gm,
    schema: addAdventurerSlashSchema,
    run: async ({ input, turn }) => {
      await addAdventurerSlash(turn, input);
    },
  },
  'engagement-roll': {
    role: ROLE.Gm,
    schema: invasionIdIntentSchema,
    run: async ({ input, app, turn }) => {
      await rollInvasionEngagement(turn, input.invasionId, app.roll);
    },
  },
  end: {
    role: ROLE.Gm,
    schema: invasionIdIntentSchema,
    run: async ({ input, turn }) => {
      await endInvasion(turn, input.invasionId);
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
