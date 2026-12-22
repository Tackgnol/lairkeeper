import {
  campaigns,
  createCampaign,
  createTestDb,
  getSetup,
  NotFoundError,
  RuleRefusedError,
  setDungeonTier,
  type TestDbHandle,
} from '@wo/db';
import { redirect, RouterContextProvider } from 'react-router';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { appContextKey, campaignAccessKey, type AppLoadContext } from '~/context';
import { defineActions } from './define-action';
import { canSee, requireRole } from './permissions';

describe('WO-032 & WO-033 permissions and defineActions', () => {
  let handle: TestDbHandle;

  beforeAll(async () => {
    handle = await createTestDb();
  }, 30000);

  afterAll(async () => {
    if (handle) {
      await handle.cleanup();
    }
  }, 30000);

  it('enforces role checks with 404 responses and event visibility filtering', () => {
    expect(canSee('gm', 'gm')).toBe(true);
    expect(canSee('gm', 'player')).toBe(false);
    expect(canSee('all', 'table')).toBe(true);

    expect(() => requireRole(null, 'player')).toThrow();
    expect(() =>
      requireRole({ campaignId: 'c1', memberId: null, role: 'table', displayName: 'Table' }, 'player')
    ).toThrow();
    expect(() =>
      requireRole({ campaignId: 'c1', memberId: 'm1', role: 'player', displayName: 'Vex' }, 'gm')
    ).toThrow();
    expect(
      requireRole({ campaignId: 'c1', memberId: 'm1', role: 'gm', displayName: 'GM' }, 'gm').role
    ).toBe('gm');
  });

  it('dispatches intent, rejects bad fields, blocks wrong roles, and commits valid actions', async () => {
    const created = await createCampaign(handle.db, {
      authUserId: 'gm-action-test',
      displayName: 'GM',
      name: 'Action Lair',
    });

    const published: number[] = [];
    const action = defineActions({
      'set-tier': {
        role: 'gm',
        schema: z.object({ tier: z.coerce.number().int().min(0).max(4) }),
        run: async ({ input, commitCtx, campaignId, access }) => {
          await commitCtx.writeEvent(campaignId, access.memberId, {
            type: 'dungeon.tier_changed',
            visibility: 'all',
            payload: { tier: input.tier },
          });
          return { tier: input.tier };
        },
      },
      refuse: {
        role: 'gm',
        schema: z.object({}),
        run: async () => {
          throw new RuleRefusedError('raidNeedsTarget', 'targetFactionId', 'No target');
        },
      },
      'check-lock': {
        role: 'gm',
        schema: z.object({}),
        run: async () => ({
          unlocked: await handle.db.select().from(campaigns).for('update', { skipLocked: true }),
        }),
      },
      missing: {
        role: 'gm',
        schema: z.object({}),
        run: async () => {
          throw new NotFoundError('gone');
        },
      },
      'change-and-leave': {
        role: 'gm',
        schema: z.object({}),
        run: async ({ turn }) => {
          await setDungeonTier(turn, 4);
          return redirect('/elsewhere');
        },
      },
    });

    const makeContext = (role: 'gm' | 'player' | 'table') => {
      const provider = new RouterContextProvider();
      const appCtx: AppLoadContext = {
        session: { userId: 'gm-action-test', isAnonymous: false },
        clientIp: '127.0.0.1',
        db: handle.db,
        bus: { publish: (_cid, msg) => published.push(msg.seq) },
        roll: async () => ({ dice: [5], kept: 5, keptIndex: 0, twoSixes: false }),
        csrfToken: 'tok',
        createTableToken: () => 'tbl',
        access: async () => ({
          campaignId: created.campaignId,
          memberId: role === 'table' ? null : created.memberId,
          role,
          displayName: role.toUpperCase(),
        }),
      };
      provider.set(appContextKey, appCtx);
      provider.set(campaignAccessKey, {
        campaignId: created.campaignId,
        memberId: role === 'table' ? null : created.memberId,
        role,
        displayName: role.toUpperCase(),
      });
      return provider;
    };

    // Wrong role (player calling GM action) throws 404 Response
    const playerForm = new FormData();
    playerForm.set('intent', 'set-tier');
    playerForm.set('tier', '3');
    await expect(
      action({
        request: new Request('http://localhost/c/x', { method: 'POST', body: playerForm }),
        params: { campaignId: created.campaignId },
        context: makeContext('player'),
        url: new URL('http://localhost/c/x'),
        pattern: '/c/:campaignId',
      })
    ).rejects.toBeInstanceOf(Response);

    // Bad field returns 422 with a structured error
    const badForm = new FormData();
    badForm.set('intent', 'set-tier');
    badForm.set('tier', '99');
    const badRes = await action({
      request: new Request('http://localhost/c/x', { method: 'POST', body: badForm }),
      params: { campaignId: created.campaignId },
      context: makeContext('gm'),
      url: new URL('http://localhost/c/x'),
      pattern: '/c/:campaignId',
    });
    expect(badRes).toMatchObject({
      init: { status: 422 },
      data: { ok: false, field: 'tier', code: 'invalidInput' },
    });

    // Valid GM submission commits and publishes
    const okForm = new FormData();
    okForm.set('intent', 'set-tier');
    okForm.set('tier', '3');
    const okRes = await action({
      request: new Request('http://localhost/c/x', { method: 'POST', body: okForm }),
      params: { campaignId: created.campaignId },
      context: makeContext('gm'),
      url: new URL('http://localhost/c/x'),
      pattern: '/c/:campaignId',
    });
    expect(okRes).toEqual({ ok: true, data: { tier: 3 } });
    expect(published.length).toBe(1);

    const submit = (intent: string) => {
      const form = new FormData();
      form.set('intent', intent);
      return action({
        request: new Request('http://localhost/c/x', { method: 'POST', body: form }),
        params: { campaignId: created.campaignId },
        context: makeContext('gm'),
        url: new URL('http://localhost/c/x'),
        pattern: '/c/:campaignId',
      });
    };

    expect(await submit('nonsense')).toMatchObject({ init: { status: 400 }, data: { ok: false } });
    expect(await submit('refuse')).toMatchObject({
      init: { status: 422 },
      data: { ok: false, code: 'raidNeedsTarget' },
    });
    await expect(submit('missing')).rejects.toMatchObject({ status: 404 });

    // The campaign is locked before the action's own work starts.
    expect(await submit('check-lock')).toEqual({ ok: true, data: { unlocked: [] } });

    // A returned redirect must not roll back the work done before it.
    expect(await submit('change-and-leave')).toMatchObject({ status: 302 });
    const setup = await getSetup(handle.db, created.campaignId);
    expect(setup?.campaign.dungeonTier).toBe(4);
  });
});
