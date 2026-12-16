import { ROLE } from '@wo/contracts';
import { getCharacterForMember, listCampaignCharacters } from '@wo/db';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { CharacterEmptyPage } from '../components/pages/CharacterEmptyPage/CharacterEmptyPage';
import { CharacterPage } from '../components/pages/CharacterPage/CharacterPage';
import type { CampaignLayoutContextData } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';
import { getAppContext, getCampaignAccess } from '../context';
import { loadCharacterSheet } from '../lib/character-sheet.server';
import { action as characterAction } from './c.character';

export { characterAction as action };

export async function loader({ params, context }: LoaderFunctionArgs) {
  const ctx = context as Readonly<RouterContextProvider>;
  const app = getAppContext(ctx);
  const access = getCampaignAccess(ctx);
  const campaignId = params.campaignId;
  if (!campaignId) {
    throw new Response('Not found', { status: 404 });
  }

  let ownChar = access.memberId
    ? await getCharacterForMember(app.db, campaignId, access.memberId)
    : null;
  if (!ownChar && access.role === ROLE.Gm) {
    const all = await listCampaignCharacters(app.db, campaignId);
    ownChar = all[0] ?? null;
  }

  return { sheet: ownChar ? await loadCharacterSheet(app, access, campaignId, ownChar.id) : null };
}

/** Route module for /c/:campaignId/me (WO-071): the viewer's own sheet. */
export default function MeRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const { sheet } = useLoaderData<typeof loader>();
  if (!sheet) {
    return <CharacterEmptyPage layout={layout} />;
  }
  return <CharacterPage layout={layout} ownSheet {...sheet} />;
}
