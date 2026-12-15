import { ROLE } from '@wo/contracts';
import {
  getCharacterForMember,
  getCharacterSheet,
  listCampaignCharacters,
} from '@wo/db';
import { applyGrants } from '@wo/rules';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { CharPhoneEmptyPage } from '../components/pages/CharPhoneEmptyPage/CharPhoneEmptyPage';
import { CharPhonePage } from '../components/pages/CharPhonePage/CharPhonePage';
import type { CampaignLayoutContextData } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';
import { getAppContext, getCampaignAccess } from '../context';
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

  if (!ownChar) {
    return { character: null, abilities: [] };
  }

  const sheet = await getCharacterSheet(app.db, campaignId, ownChar.id);
  if (!sheet) {
    return { character: null, abilities: [] };
  }

  const limits = applyGrants(
    sheet.character.callingKey,
    sheet.abilities.map((a) => ({ key: a.abilityKey }))
  );

  return {
    character: {
      ...sheet.character,
      maxHearts: limits.maxHearts,
      goldCap: limits.goldCap,
    },
    abilities: sheet.abilities,
  };
}

/** Route module for /c/:campaignId/me (WO-071). */
export default function MeRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  if (!data.character) {
    return <CharPhoneEmptyPage layout={layout} />;
  }
  return <CharPhonePage layout={layout} character={data.character} abilities={data.abilities} />;
}
