import { ROLE } from '@wo/contracts';
import {
  addDungeonFeature,
  addDungeonRoom,
  addRoomLink,
  getDungeon,
  moveDungeonRoom,
  refRoomDataSchema,
  removeRoomLink,
  setDungeonTier,
} from '@wo/db';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { DungeonGmPage } from '../components/pages/DungeonGmPage/DungeonGmPage';
import { DungeonPlayerPage } from '../components/pages/DungeonPlayerPage/DungeonPlayerPage';
import type { CampaignLayoutContextData } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';
import { getAppContext } from '../context';
import { defineActions } from '../lib/define-action';
import type { DungeonThemeBuildStatus } from '../lib/dungeon';
import {
  addDungeonFeatureSchema,
  addDungeonRoomSchema,
  addRoomLinkSchema,
  moveDungeonRoomSchema,
  removeRoomLinkSchema,
  setDungeonTierSchema,
} from '../lib/route-schemas';
import { useViewMode } from '../lib/view-mode';

export async function loader({ params, context }: LoaderFunctionArgs) {
  const app = getAppContext(context as Readonly<RouterContextProvider>);
  const campaignId = params.campaignId;
  if (!campaignId) {
    throw new Response('Not found', { status: 404 });
  }
  const data = await getDungeon(app.db, campaignId);
  if (!data) {
    throw new Response('Not found', { status: 404 });
  }

  const builtByKey = new Map(data.rooms.map((r) => [r.roomKey, r]));

  return {
    rooms: data.rooms,
    links: data.links,
    features: data.features,
    packs: data.packs.map((p) => ({
      id: p.id,
      name: p.name,
      roomId: p.roomId,
      tokenFile: p.tokenFile,
    })),
    dutyOwners: data.dutyOwners,
    themeRooms: data.themeRooms.map((tr) => {
      const refData = refRoomDataSchema.parse(tr.data);
      const built = builtByKey.get(tr.key);
      const status: DungeonThemeBuildStatus = !built
        ? { state: 'not_started' }
        : built.isBuilding
          ? { state: 'building', filled: built.buildFilled, size: built.buildSize }
          : { state: 'built' };
      return {
        key: tr.key,
        name: refData.name,
        materials: refData.materials_examples,
        status,
      };
    }),
  };
}

export const action = defineActions({
  'set-tier': {
    role: ROLE.Gm,
    schema: setDungeonTierSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await setDungeonTier(commitCtx, campaignId, access.memberId, input.tier);
    },
  },
  'add-room': {
    role: ROLE.Gm,
    schema: addDungeonRoomSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await addDungeonRoom(commitCtx, campaignId, access.memberId, input);
    },
  },
  'add-feature': {
    role: ROLE.Gm,
    schema: addDungeonFeatureSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await addDungeonFeature(commitCtx, campaignId, access.memberId, input);
    },
  },
  'move-room': {
    role: ROLE.Gm,
    schema: moveDungeonRoomSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await moveDungeonRoom(commitCtx, campaignId, access.memberId, input);
    },
  },
  'add-link': {
    role: ROLE.Gm,
    schema: addRoomLinkSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await addRoomLink(commitCtx, campaignId, access.memberId, input);
    },
  },
  'remove-link': {
    role: ROLE.Gm,
    schema: removeRoomLinkSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await removeRoomLink(commitCtx, campaignId, access.memberId, input.linkId);
    },
  },
});

/** Route module for /c/:campaignId/dungeon (WO-062). */
export default function DungeonRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  const { effectiveMode } = useViewMode();

  if (effectiveMode === ROLE.Gm) {
    return <DungeonGmPage layout={layout} {...data} />;
  }
  return <DungeonPlayerPage layout={layout} {...data} />;
}
