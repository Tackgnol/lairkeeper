import { getCampaignLayoutData } from '@wo/db';
import {
  Outlet,
  useLoaderData,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { CampaignLayoutTemplate } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate';
import type { CampaignLayoutContextData } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';
import { getAppContext, getCampaignAccess } from '../context';
import { readGrimoirePinnedFromCookieHeader } from '../lib/grimoire';
import { campaignAccessMiddleware } from '../middleware/campaign';

export const middleware = [campaignAccessMiddleware];

export async function loader({ params, context, request }: LoaderFunctionArgs) {
  const ctx = context as Readonly<RouterContextProvider>;
  const app = getAppContext(ctx);
  const access = getCampaignAccess(ctx);
  const campaignId = params.campaignId;
  if (!campaignId) {
    throw new Response('Not found', { status: 404 });
  }

  const summary = await getCampaignLayoutData(app.db, campaignId, access.memberId);
  if (!summary) {
    throw new Response('Not found', { status: 404 });
  }

  const layoutData: CampaignLayoutContextData = {
    campaignId: summary.campaign.id,
    campaignName: summary.campaign.name,
    themeKey: summary.campaign.themeKey,
    dungeonTier: summary.campaign.dungeonTier,
    cycleNumber: summary.campaign.cycleNumber,
    currentCycleStep: summary.campaign.currentCycleStep,
    playersVoteOnRaids: summary.campaign.playersVoteOnRaids,
    role: access.role,
    memberId: access.memberId,
    displayName: access.displayName,
    firstCharacterId: summary.firstCharacterId,
    ownCharacterId: summary.ownCharacterId,
    hasActiveInvasion: summary.hasActiveInvasion,
    pendingDutyRequestId: summary.pendingDutyRequestId,
    grimoirePinned: readGrimoirePinnedFromCookieHeader(request.headers.get('cookie')),
  };

  return layoutData;
}

/** Campaign layout route mounting SSE realtime stream and ViewMode context. */
export default function CampaignLayoutRoute() {
  const data = useLoaderData<typeof loader>();
  return (
    <CampaignLayoutTemplate data={data}>
      <Outlet context={data} />
    </CampaignLayoutTemplate>
  );
}
