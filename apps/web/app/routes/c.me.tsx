import { findActorCharacter } from '@wo/db';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { CharacterEmptyPage } from '@pages/CharacterEmptyPage/CharacterEmptyPage';
import { CharacterPage } from '@pages/CharacterPage/CharacterPage';
import type { CampaignLayoutContextData } from '~/lib/campaign-layout';
import { getAppContext, getCampaignAccess } from '~/context';
import { loadCharacterSheet } from '~/lib/character-sheet.server';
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

  const ownChar = await findActorCharacter(app.db, campaignId, access);

  return { sheet: ownChar ? await loadCharacterSheet(app, access, campaignId, ownChar.id) : null };
}

/** Route module for /c/:campaignId/me (WO-071): the viewer's own sheet. */
export default function MeRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const { sheet } = useLoaderData<typeof loader>();
  if (!sheet) {
    return <CharacterEmptyPage layout={layout} />;
  }
  return <CharacterPage key={sheet.character.id} layout={layout} ownSheet {...sheet} />;
}
