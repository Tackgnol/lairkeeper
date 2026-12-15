import { ROLE } from '@wo/contracts';
import {
  createGmClock,
  getGmScreen,
  markGmCompel,
  markGmReminder,
  saveGmSessionNote,
  startNewGmSession,
  tickCampaignClock,
  togglePocketedFallout,
} from '@wo/db';
import QRCode from 'qrcode';
import {
  useLoaderData,
  useOutletContext,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { GmScreenPage } from '../components/pages/GmScreenPage/GmScreenPage';
import type { CampaignLayoutContextData } from '../components/templates/CampaignLayoutTemplate/CampaignLayoutTemplate.models';
import { getAppContext, getCampaignAccess } from '../context';
import { defineActions } from '../lib/define-action';
import { requireRole } from '../lib/permissions';
import {
  addGmClockSchema,
  clockIdIntentSchema,
  emptyIntentSchema,
  markCompelSchema,
  markReminderSchema,
  saveGmNoteSchema,
  togglePocketSchema,
} from '../lib/route-schemas';

const GM_REMINDER_KEYS = [
  'roll_imps_downtime',
  'compel_impulses',
  'dark_bargain',
  'dangerous_loot',
  'camera_moving',
  'quiet_player',
] as const;

export async function loader({ params, request, context }: LoaderFunctionArgs) {
  const ctx = context as Readonly<RouterContextProvider>;
  const app = getAppContext(ctx);
  const access = requireRole(getCampaignAccess(ctx), ROLE.Gm);
  const campaignId = params.campaignId;
  if (!campaignId || access.campaignId !== campaignId) {
    throw new Response('Not found', { status: 404 });
  }

  const data = await getGmScreen(app.db, campaignId);
  if (!data) {
    throw new Response('Not found', { status: 404 });
  }

  const markMap = new Map(data.compelMarks.map((m) => [m.key, m.marked]));
  const origin = new URL(request.url).origin;
  const tableToken = app.createTableToken(campaignId);
  const tableUrl = `/api/c/${campaignId}/table/${tableToken}`;
  const tableQrDataUrl = await QRCode.toDataURL(`${origin}${tableUrl}`, {
    width: 140,
    margin: 1,
  });

  return {
    sessionNumber: data.campaign.sessionNumber,
    characters: data.characters.map((ch) => ({
      id: ch.id,
      name: ch.name,
      race: ch.race,
      callingKey: ch.callingKey,
      stress: ch.stress,
      impulse: ch.impulse,
      revelry: ch.revelry,
      portraitFile: ch.portraitFile,
      impulseMarked: Boolean(markMap.get(`${ch.id}_impulse`)),
      revelryMarked: Boolean(markMap.get(`${ch.id}_revelry`)),
    })),
    reminders: GM_REMINDER_KEYS.map((key) => ({
      key,
      marked: Boolean(markMap.get(key)),
    })),
    pocketed: data.pocketed,
    gmClocks: data.gmClocks.map((c) => ({
      id: c.id,
      name: c.name,
      filled: c.filled,
      size: c.size,
    })),
    majorInvasions: data.majorInvasions,
    sessionNote: data.notes.find((n) => n.scope === 'session')?.content ?? '',
    tableUrl,
    tableQrDataUrl,
  };
}

export const action = defineActions({
  'mark-compel': {
    role: ROLE.Gm,
    schema: markCompelSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await markGmCompel(commitCtx, campaignId, access.memberId, {
        characterId: input.characterId,
        kind: input.kind,
        marked: input.marked === 'true',
      });
    },
  },
  'mark-reminder': {
    role: ROLE.Gm,
    schema: markReminderSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await markGmReminder(commitCtx, campaignId, access.memberId, {
        key: input.key,
        marked: input.marked === 'true',
      });
    },
  },
  'toggle-pocket': {
    role: ROLE.Gm,
    schema: togglePocketSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await togglePocketedFallout(commitCtx, campaignId, access.memberId, {
        slotId: input.slotId,
        held: input.held === 'true',
      });
    },
  },
  'tick-clock': {
    role: ROLE.Gm,
    schema: clockIdIntentSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await tickCampaignClock(commitCtx, campaignId, access.memberId, input.clockId);
    },
  },
  'add-clock': {
    role: ROLE.Gm,
    schema: addGmClockSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await createGmClock(commitCtx, campaignId, access.memberId, input);
    },
  },
  'save-note': {
    role: ROLE.Gm,
    schema: saveGmNoteSchema,
    run: async ({ input, commitCtx, campaignId, access }) => {
      await saveGmSessionNote(commitCtx, campaignId, access.memberId, input.content);
    },
  },
  'new-session': {
    role: ROLE.Gm,
    schema: emptyIntentSchema,
    run: async ({ commitCtx, campaignId, access }) => {
      await startNewGmSession(commitCtx, campaignId, access.memberId);
    },
  },
});

/** Route module for /c/:campaignId/gm (WO-067). */
export default function GmRoute() {
  const layout = useOutletContext<CampaignLayoutContextData>();
  const data = useLoaderData<typeof loader>();
  return <GmScreenPage layout={layout} {...data} />;
}
