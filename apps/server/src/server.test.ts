import { createCampaign, createTestDb, type TestDbHandle } from '@wo/db';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '#app';
import {
  DEV_USER_COOKIE_NAME,
  TABLE_COOKIE_NAME,
  canSeeEvent,
  createTableToken,
  isDevAuthEnabled,
  sanitizeRelativeRedirect,
  signDevUserCookie,
  verifyDevUserCookie,
  verifyTableToken,
} from '#lib/campaign-access';

describe('apps/server core routes and security (WO-002, WO-030..WO-032, WO-041)', () => {
  let handle: TestDbHandle;
  let app: FastifyInstance;
  let prevEnableDevAuth: string | undefined;

  beforeAll(async () => {
    prevEnableDevAuth = process.env.ENABLE_DEV_AUTH;
    process.env.ENABLE_DEV_AUTH = '1';
    handle = await createTestDb();
    app = await buildApp({
      db: handle.db,
      mountWeb: false,
      logger: false,
      rateLimitMax: 1000,
      joinRateLimitMax: 2,
    });
    await app.ready();
  }, 30000);

  afterAll(async () => {
    if (prevEnableDevAuth === undefined) {
      delete process.env.ENABLE_DEV_AUTH;
    } else {
      process.env.ENABLE_DEV_AUTH = prevEnableDevAuth;
    }
    if (app) {
      await app.close();
    }
    if (handle) {
      await handle.cleanup();
    }
  }, 30000);

  it('serves GET /health directly from Fastify', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
  });

  it('signs and verifies table tokens and enforces visibility rules', () => {
    const token = createTableToken('camp-123', 1_000);
    expect(verifyTableToken(token, 'camp-123', 2_000)).toBe(true);
    expect(verifyTableToken(token, 'other-camp', 2_000)).toBe(false);
    expect(verifyTableToken(token, 'camp-123', 1_000 + 13 * 60 * 60 * 1000)).toBe(false);

    expect(canSeeEvent('gm', 'gm')).toBe(true);
    expect(canSeeEvent('gm', 'player')).toBe(false);
    expect(canSeeEvent('gm', 'table')).toBe(false);
    expect(canSeeEvent('all', 'table')).toBe(true);

    const signed = signDevUserCookie('player-a');
    expect(verifyDevUserCookie(signed)).toBe('player-a');
    expect(verifyDevUserCookie('player-a')).toBeNull();
    expect(verifyDevUserCookie(`${signed}tampered`)).toBeNull();

    expect(sanitizeRelativeRedirect('/c/123/me?tab=1')).toBe('/c/123/me?tab=1');
    expect(sanitizeRelativeRedirect('/\\evil.com')).toBe('/');
    expect(sanitizeRelativeRedirect('//evil.com')).toBe('/');
    expect(sanitizeRelativeRedirect('https://evil.com')).toBe('/');
    expect(sanitizeRelativeRedirect('/safe\\path')).toBe('/');
  });

  it('requires explicit ENABLE_DEV_AUTH=1 (never in production) and blocks /\\ open redirects on /api/dev/persona', async () => {
    const backslashRes = await app.inject({
      method: 'GET',
      url: '/api/dev/persona?userId=demo-gm-user&redirect=/%5Cevil.com',
    });
    expect(backslashRes.statusCode).toBe(302);
    expect(backslashRes.headers.location).toBe('/');

    const protocolRelativeRes = await app.inject({
      method: 'GET',
      url: '/api/dev/persona?userId=demo-gm-user&redirect=//evil.com',
    });
    expect(protocolRelativeRes.statusCode).toBe(302);
    expect(protocolRelativeRes.headers.location).toBe('/');

    const savedNodeEnv = process.env.NODE_ENV;
    const savedOptIn = process.env.ENABLE_DEV_AUTH;
    try {
      delete process.env.ENABLE_DEV_AUTH;
      process.env.NODE_ENV = 'development';
      expect(isDevAuthEnabled()).toBe(false);

      const lockedApp = await buildApp({
        db: handle.db,
        mountWeb: false,
        logger: false,
        rateLimitMax: 1000,
      });
      await lockedApp.ready();
      const disabledRes = await lockedApp.inject({
        method: 'GET',
        url: '/api/dev/persona?userId=demo-gm-user',
      });
      expect(disabledRes.statusCode).toBe(404);
      await lockedApp.close();

      process.env.ENABLE_DEV_AUTH = '1';
      process.env.NODE_ENV = 'production';
      expect(isDevAuthEnabled()).toBe(false);
    } finally {
      process.env.NODE_ENV = savedNodeEnv;
      process.env.ENABLE_DEV_AUTH = savedOptIn;
    }
  });

  it('returns 404 to strangers on SSE stream and rate-limits /api/join per visitor IP', async () => {
    const created = await createCampaign(handle.db, {
      authUserId: 'gm-1',
      displayName: 'GM',
      name: 'Rate Lair',
    });

    const strangerStream = await app.inject({
      method: 'GET',
      url: `/api/c/${created.campaignId}/stream`,
    });
    expect(strangerStream.statusCode).toBe(404);

    // Activate table cookie via signed link
    const token = createTableToken(created.campaignId);
    const tableRes = await app.inject({
      method: 'GET',
      url: `/api/c/${created.campaignId}/table/${token}`,
    });
    expect(tableRes.statusCode).toBe(302);
    expect(tableRes.headers['set-cookie']).toContain(`${TABLE_COOKIE_NAME}=`);

    // Obtain CSRF token for POST /api/join
    const csrfRes = await app.inject({
      method: 'GET',
      url: '/api/csrf-token',
      remoteAddress: '172.18.0.1',
      headers: { 'cf-connecting-ip': '198.51.100.11' },
    });
    const { token: csrfToken } = csrfRes.json() as { token: string };
    const csrfCookie = (csrfRes.headers['set-cookie'] as string | string[] | undefined) ?? '';
    const cookieHeader = Array.isArray(csrfCookie)
      ? csrfCookie.map((c) => c.split(';')[0]).join('; ')
      : csrfCookie.split(';')[0] ?? '';

    const joinA1 = await app.inject({
      method: 'POST',
      url: '/api/join',
      remoteAddress: '172.18.0.1',
      headers: {
        'cf-connecting-ip': '198.51.100.11',
        'x-csrf-token': csrfToken,
        cookie: `${cookieHeader}; ${DEV_USER_COOKIE_NAME}=${signDevUserCookie('player-a')}`,
      },
      payload: { code: created.joinCode, displayName: 'Player A' },
    });
    expect(joinA1.statusCode).toBe(200);

    const joinA2 = await app.inject({
      method: 'POST',
      url: '/api/join',
      remoteAddress: '172.18.0.1',
      headers: {
        'cf-connecting-ip': '198.51.100.11',
        'x-csrf-token': csrfToken,
        cookie: `${cookieHeader}; ${DEV_USER_COOKIE_NAME}=${signDevUserCookie('player-a')}`,
      },
      payload: { code: created.joinCode, displayName: 'Player A' },
    });
    expect(joinA2.statusCode).toBe(200);

    // 3rd join from visitor A exceeds joinRateLimitMax=2 -> 429
    const joinA3 = await app.inject({
      method: 'POST',
      url: '/api/join',
      remoteAddress: '172.18.0.1',
      headers: {
        'cf-connecting-ip': '198.51.100.11',
        'x-csrf-token': csrfToken,
        cookie: `${cookieHeader}; ${DEV_USER_COOKIE_NAME}=${signDevUserCookie('player-a')}`,
      },
      payload: { code: created.joinCode, displayName: 'Player A' },
    });
    expect(joinA3.statusCode).toBe(429);

    // Visitor B behind the same proxy still joins cleanly
    const csrfResB = await app.inject({
      method: 'GET',
      url: '/api/csrf-token',
      remoteAddress: '172.18.0.1',
      headers: { 'cf-connecting-ip': '198.51.100.22' },
    });
    const { token: csrfTokenB } = csrfResB.json() as { token: string };
    const csrfCookieB = (csrfResB.headers['set-cookie'] as string | string[] | undefined) ?? '';
    const cookieHeaderB = Array.isArray(csrfCookieB)
      ? csrfCookieB.map((c) => c.split(';')[0]).join('; ')
      : csrfCookieB.split(';')[0] ?? '';

    const joinB = await app.inject({
      method: 'POST',
      url: '/api/join',
      remoteAddress: '172.18.0.1',
      headers: {
        'cf-connecting-ip': '198.51.100.22',
        'x-csrf-token': csrfTokenB,
        cookie: `${cookieHeaderB}; ${DEV_USER_COOKIE_NAME}=${signDevUserCookie('player-b')}`,
      },
      payload: { code: created.joinCode, displayName: 'Player B' },
    });
    expect(joinB.statusCode).toBe(200);
  });
});
