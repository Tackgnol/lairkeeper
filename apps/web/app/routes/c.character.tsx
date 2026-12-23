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
    run: async ({ input, turn }) => {
      await updateCharacterStress(turn, input.delta, input.characterId);
    },
  },
  'toggle-heart': {
    role: ROLE.Player,
    schema: toggleHeartSchema,
    run: async ({ input, turn }) => {
      await updateCharacterHearts(turn, input.hearts, input.characterId);
    },
  },
  'set-shock': {
    role: ROLE.Player,
    schema: setShockSchema,
    run: async ({ input, turn }) => {
      const shockedAttribute = input.attribute === '' ? null : input.attribute;
      await updateCharacterShock(turn, shockedAttribute, input.characterId);
    },
  },
  'toggle-bloodied': {
    role: ROLE.Player,
    schema: toggleBloodiedSchema,
    run: async ({ input, turn }) => {
      await updateCharacterBloodied(turn, input.bloodied === 'true', input.characterId);
    },
  },
  'mark-xp': {
    role: ROLE.Player,
    schema: markXpSchema,
    run: async ({ input, turn }) => {
      await markCharacterXp(turn, input, input.characterId);
    },
  },
  'use-supply': {
    role: ROLE.Player,
    schema: useSupplySchema,
    run: async ({ input, turn }) => {
      await toggleCharacterSupply(turn, input.index, input.characterId);
    },
  },
  'roll-action': {
    role: ROLE.Player,
    schema: rollActionSchema,
    run: async ({ input, app, turn }) => {
      const roll = await rollCharacterAction(
        turn,
        {
          actionKey: input.actionKey,
          attributeKey: input.attributeKey,
          spendHeart: input.spendHeart === 'true',
          mode: input.mode,
        },
        app.roll,
        input.characterId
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
