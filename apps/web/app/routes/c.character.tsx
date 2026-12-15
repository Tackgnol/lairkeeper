import { ROLE } from '@wo/contracts';
import {
  getCharacterSheet,
  markCharacterXp,
  rollCharacterAction,
  toggleCharacterSupply,
  updateCharacterBloodied,
  updateCharacterHearts,
  updateCharacterShock,
  updateCharacterStress,
} from '@wo/db';
import { applyGrants } from '@wo/rules';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { CharacterPage } from '../components/pages/CharacterPage/CharacterPage';
import type { CampaignLayoutContextData } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';
import { getAppContext, getCampaignAccess } from '../context';
import { defineActions } from '../lib/define-action';
import {
  markXpSchema,
  rollActionSchema,
  setShockSchema,
  setStressSchema,
  toggleBloodiedSchema,
  toggleHeartSchema,
  useSupplySchema,
} from '../lib/route-schemas';

export async function loader({ params, context }: LoaderFunctionArgs) {
  const ctx = context as Readonly<RouterContextProvider>;
  const app = getAppContext(ctx);
  const access = getCampaignAccess(ctx);
  const { campaignId, characterId } = params;
  if (!campaignId || !characterId) {
    throw new Response('Not found', { status: 404 });
  }
  const sheet = await getCharacterSheet(app.db, campaignId, characterId);
  if (!sheet) {
    throw new Response('Not found', { status: 404 });
  }

  const limits = applyGrants(
    sheet.character.callingKey,
    sheet.abilities.map((a) => ({ key: a.abilityKey }))
  );
  const canEdit = access.role === ROLE.Gm || access.memberId === sheet.character.memberId;

  return {
    canEdit,
    character: {
      ...sheet.character,
      maxHearts: limits.maxHearts,
      goldCap: limits.goldCap,
    },
    abilities: sheet.abilities,
    clocks: sheet.clocks,
    minionPacks: sheet.minionPacks,
    partyCharacters: sheet.partyCharacters,
  };
}

export const action = defineActions({
  'set-stress': {
    role: ROLE.Player,
    schema: setStressSchema,
    run: async ({ input, commitCtx, campaignId, access, params }) => {
      await updateCharacterStress(commitCtx, campaignId, access, input.delta, params.characterId);
    },
  },
  'toggle-heart': {
    role: ROLE.Player,
    schema: toggleHeartSchema,
    run: async ({ input, commitCtx, campaignId, access, params }) => {
      await updateCharacterHearts(commitCtx, campaignId, access, input.hearts, params.characterId);
    },
  },
  'set-shock': {
    role: ROLE.Player,
    schema: setShockSchema,
    run: async ({ input, commitCtx, campaignId, access, params }) => {
      const shockedAttribute = input.attribute === '' ? null : input.attribute;
      await updateCharacterShock(commitCtx, campaignId, access, shockedAttribute, params.characterId);
    },
  },
  'toggle-bloodied': {
    role: ROLE.Player,
    schema: toggleBloodiedSchema,
    run: async ({ input, commitCtx, campaignId, access, params }) => {
      await updateCharacterBloodied(
        commitCtx,
        campaignId,
        access,
        input.bloodied === 'true',
        params.characterId
      );
    },
  },
  'mark-xp': {
    role: ROLE.Player,
    schema: markXpSchema,
    run: async ({ input, commitCtx, campaignId, access, params }) => {
      await markCharacterXp(commitCtx, campaignId, access, input, params.characterId);
    },
  },
  'use-supply': {
    role: ROLE.Player,
    schema: useSupplySchema,
    run: async ({ input, commitCtx, campaignId, access, params }) => {
      await toggleCharacterSupply(commitCtx, campaignId, access, input.index, params.characterId);
    },
  },
  'roll-action': {
    role: ROLE.Player,
    schema: rollActionSchema,
    run: async ({ input, app, commitCtx, campaignId, access, params }) => {
      const roll = await rollCharacterAction(
        commitCtx,
        campaignId,
        access,
        {
          actionKey: input.actionKey,
          attributeKey: input.attributeKey,
          spendHeart: input.spendHeart === 'true',
          mode: input.mode,
        },
        app.roll,
        params.characterId
      );
      return { roll };
    },
  },
});

/** Route module for /c/:campaignId/characters/:characterId (WO-068). */
export default function CharacterRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  return <CharacterPage layout={layout} {...data} />;
}
