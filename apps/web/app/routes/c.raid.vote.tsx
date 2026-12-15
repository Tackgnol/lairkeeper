import { ROLE } from '@wo/contracts';
import { castRaidVote, getCharacterForMember, getRaidBoard, lockRaidVote } from '@wo/db';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { RaidPhonePage } from '../components/pages/RaidPhonePage/RaidPhonePage';
import type { CampaignLayoutContextData } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';
import { getAppContext, getCampaignAccess } from '../context';
import { defineActions } from '../lib/define-action';
import { mapRaidBoardView } from '../lib/raid-board';
import { castRaidVoteSchema, lockRaidVoteSchema } from '../lib/route-schemas';

export async function loader({ params, context }: LoaderFunctionArgs) {
  const ctx = context as Readonly<RouterContextProvider>;
  const app = getAppContext(ctx);
  const access = getCampaignAccess(ctx);
  const campaignId = params.campaignId;
  if (!campaignId) {
    throw new Response('Not found', { status: 404 });
  }
  const board = await getRaidBoard(app.db, campaignId);
  if (!board) {
    throw new Response('Not found', { status: 404 });
  }

  const ownChar = access.memberId
    ? await getCharacterForMember(app.db, campaignId, access.memberId)
    : null;
  const mine = board.votes.find((v) => v.memberId === access.memberId);
  const view = mapRaidBoardView(board);

  return {
    raidId: board.raid?.id ?? null,
    factions: view.factions,
    plans: view.plans,
    myVote: {
      targetFactionId: mine?.targetFactionId ?? board.raid?.targetFactionId ?? null,
      planKey: mine?.planKey ?? board.raid?.planKey ?? 'stealth',
      locked: mine?.locked ?? false,
    },
    voteCounts: view.voteSummary,
    myPortraitFile: ownChar?.portraitFile ?? 'pc-vex.png',
  };
}

export const action = defineActions({
  'cast-vote': {
    role: ROLE.Player,
    schema: castRaidVoteSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      if (!access.memberId) {
        return;
      }
      await castRaidVote(commitCtx, campaignId, access.memberId, input);
    },
  },
  'lock-vote': {
    role: ROLE.Player,
    schema: lockRaidVoteSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      if (!access.memberId) {
        return;
      }
      await lockRaidVote(commitCtx, campaignId, access.memberId, {
        raidId: input.raidId,
        locked: input.locked === 'true',
      });
    },
  },
});

/** Route module for /c/:campaignId/raid/vote (WO-072). */
export default function RaidVoteRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  return <RaidPhonePage layout={layout} {...data} />;
}
