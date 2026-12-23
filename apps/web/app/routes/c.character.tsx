import { ROLE } from '@wo/contracts';
import {
  markCharacterXp,
  rollCharacterAction,
  setCharacterActive,
  toggleCharacterSupply,
  updateCharacterBloodied,
  updateCharacterHearts,
  updateCharacterShock,
  updateCharacterStress,
} from '@wo/db';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { CharacterPage } from '@pages/CharacterPage/CharacterPage';
import type { CampaignLayoutContextData } from '~/lib/campaign-layout';
import { getAppContext, getCampaignAccess } from '~/context';
import { loadCharacterSheet } from '~/lib/character-sheet.server';
import { defineActions } from '~/lib/define-action';
import {
  characterIdIntentSchema,
  markXpSchema,
  rollActionSchema,
  setShockSchema,
  setStressSchema,
  toggleBloodiedSchema,
  toggleHeartSchema,
  useSupplySchema,
} from '~/lib/route-schemas';

export async function loader({ params, context }: LoaderFunctionArgs) {
  const ctx = context as Readonly<RouterContextProvider>;
  const { campaignId, characterId } = params;
  if (!campaignId || !characterId) {
    throw new Response('Not found', { status: 404 });
  }
  const data = await loadCharacterSheet(
    getAppContext(ctx),
    getCampaignAccess(ctx),
    campaignId,
    characterId
  );
  if (!data) {
    throw new Response('Not found', { status: 404 });
  }
  return data;
}

export const action = defineActions({
  'leave-play': {
    role: ROLE.Player,
    schema: characterIdIntentSchema,
    run: async ({ input, turn }) => {
      await setCharacterActive(turn, input.characterId, false);
    },
  },
  'return-to-play': {
    role: ROLE.Gm,
    schema: characterIdIntentSchema,
    run: async ({ input, turn }) => {
      await setCharacterActive(turn, input.characterId, true);
    },
  },
  'set-stress': {
    role: ROLE.Player,
    schema: setStressSchema,
    run: async ({ input, turn, params }) => {
      await updateCharacterStress(turn, input.delta, params.characterId);
    },
  },
  'toggle-heart': {
    role: ROLE.Player,
    schema: toggleHeartSchema,
    run: async ({ input, turn, params }) => {
      await updateCharacterHearts(turn, input.hearts, params.characterId);
    },
  },
  'set-shock': {
    role: ROLE.Player,
    schema: setShockSchema,
    run: async ({ input, turn, params }) => {
      const shockedAttribute = input.attribute === '' ? null : input.attribute;
      await updateCharacterShock(
        turn,
        shockedAttribute,
        params.characterId
      );
    },
  },
  'toggle-bloodied': {
    role: ROLE.Player,
    schema: toggleBloodiedSchema,
    run: async ({ input, turn, params }) => {
      await updateCharacterBloodied(
        turn,
        input.bloodied === 'true',
        params.characterId
      );
    },
  },
  'mark-xp': {
    role: ROLE.Player,
    schema: markXpSchema,
    run: async ({ input, turn, params }) => {
      await markCharacterXp(turn, input, params.characterId);
    },
  },
  'use-supply': {
    role: ROLE.Player,
    schema: useSupplySchema,
    run: async ({ input, turn, params }) => {
      await toggleCharacterSupply(turn, input.index, params.characterId);
    },
  },
  'roll-action': {
    role: ROLE.Player,
    schema: rollActionSchema,
    run: async ({ input, app, turn, params }) => {
      const roll = await rollCharacterAction(
        turn,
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
