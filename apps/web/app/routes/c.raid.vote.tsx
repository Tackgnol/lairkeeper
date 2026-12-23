import { ROLE } from '@wo/contracts';
import { castRaidVote, getActiveCharacterForMember, getRaidBoard, RAID_DEFAULTS, unlockRaidVote } from '@wo/db';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { RaidVotePage } from '@pages/RaidVotePage/RaidVotePage';
import type { CampaignLayoutContextData } from '~/lib/campaign-layout';
import { getAppContext, getCampaignAccess } from '~/context';
import { defineActions } from '~/lib/define-action';
import { mapRaidBoardView } from '~/lib/raid-board';
import { castRaidVoteSchema, emptyIntentSchema } from '~/lib/route-schemas';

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
    ? await getActiveCharacterForMember(app.db, campaignId, access.memberId)
    : null;
  const mine = board.votes.find((v) => v.memberId === access.memberId);
  const choice = mine ?? board.openRaid ?? RAID_DEFAULTS;
  const view = mapRaidBoardView(board);

  return {
    factions: view.factions,
    plans: view.plans,
    myVote: {
      targetFactionId: choice.targetFactionId,
      planKey: choice.planKey,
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
    run: async ({ input, turn }) => {
      await castRaidVote(turn, input);
    },
  },
  'lock-vote': {
    role: ROLE.Player,
    schema: castRaidVoteSchema,
    run: async ({ input, turn }) => {
      await castRaidVote(turn, { ...input, locked: true });
    },
  },
  'unlock-vote': {
    role: ROLE.Player,
    schema: emptyIntentSchema,
    run: async ({ turn }) => {
      await unlockRaidVote(turn);
    },
  },
});

/** Route module for /c/:campaignId/raid/vote (WO-072). */
export default function RaidVoteRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  return <RaidVotePage layout={layout} {...data} />;
}
