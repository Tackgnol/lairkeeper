import { createHmac, timingSafeEqual } from 'node:crypto';
import { ROLE, type Role } from '@wo/contracts';
import { getMemberForUser, type Database } from '@wo/db';
import type { FastifyRequest } from 'fastify';

export const TABLE_COOKIE_NAME = 'wo_table_access';
export const DEV_USER_COOKIE_NAME = 'wo_dev_user';
const TABLE_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

export interface SessionInfo {
  userId: string;
  isAnonymous: boolean;
  displayName?: string;
}

export interface CampaignAccess {
  campaignId: string;
  memberId: string | null;
  role: Role;
  displayName: string;
}

/** True only when explicitly opted in via ENABLE_DEV_AUTH=1 and never in production builds. */
export function isDevAuthEnabled(): boolean {
  return process.env.NODE_ENV !== 'production' && process.env.ENABLE_DEV_AUTH === '1';
}

/** Accept only same-origin relative redirect paths (rejecting //, /\, backslashes, or off-origin URLs). */
export function sanitizeRelativeRedirect(redirect: string | undefined): string {
  if (!redirect || !/^\/(?![/\\])/.test(redirect) || /[\r\n\\]/.test(redirect)) {
    return '/';
  }
  try {
    const parsed = new URL(redirect, 'http://lairkeeper.local');
    if (parsed.origin !== 'http://lairkeeper.local') {
      return '/';
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return '/';
  }
}

function cookieSecret(): string {
  const configured = process.env.TABLE_COOKIE_SECRET || process.env.BETTER_AUTH_SECRET;
  if (configured) {
    return configured;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('TABLE_COOKIE_SECRET or BETTER_AUTH_SECRET must be set in production');
  }
  return 'dev-table-secret-change-me-32-chars';
}

function signPayload(payload: string): string {
  return createHmac('sha256', cookieSecret()).update(payload).digest('base64url');
}

function constantTimeMatch(actual: string, expected: string): boolean {
  const aBuf = Buffer.from(actual);
  const bBuf = Buffer.from(expected);
  return aBuf.length === bBuf.length && timingSafeEqual(aBuf, bBuf);
}

/** Sign a dev/test persona cookie value with HMAC-SHA256 so raw cookie spoofing fails. */
export function signDevUserCookie(userId: string): string {
  return `${userId}.${signPayload(`dev:${userId}`)}`;
}

/** Verify a signed dev/test persona cookie value and return its userId, or null if invalid. */
export function verifyDevUserCookie(raw: string | undefined): string | null {
  if (!raw) {
    return null;
  }
  const splitAt = raw.lastIndexOf('.');
  if (splitAt <= 0) {
    return null;
  }
  const userId = raw.slice(0, splitAt);
  const sig = raw.slice(splitAt + 1);
  if (!sig || !constantTimeMatch(sig, signPayload(`dev:${userId}`))) {
    return null;
  }
  return userId;
}

/** Sign a 12-hour table-view access token for a specific campaign. */
export function createTableToken(campaignId: string, nowMs = Date.now()): string {
  const expiresAt = nowMs + TABLE_TOKEN_TTL_MS;
  const payload = `${campaignId}.${expiresAt}`;
  return `${payload}.${signPayload(payload)}`;
}

/** Verify a signed table-view token and check expiration and campaign match. */
export function verifyTableToken(
  token: string | undefined,
  campaignId: string,
  nowMs = Date.now()
): boolean {
  if (!token) {
    return false;
  }
  const parts = token.split('.');
  if (parts.length !== 3) {
    return false;
  }
  const [tokenCampaignId, expiresRaw, sig] = parts;
  if (!tokenCampaignId || !expiresRaw || !sig || tokenCampaignId !== campaignId) {
    return false;
  }
  const expiresAt = Number(expiresRaw);
  if (!Number.isFinite(expiresAt) || expiresAt < nowMs) {
    return false;
  }
  return constantTimeMatch(sig, signPayload(`${tokenCampaignId}.${expiresRaw}`));
}

/** Determine whether a viewer role may see a campaign event based on visibility. */
export function canSeeEvent(visibility: 'all' | 'gm', role: Role): boolean {
  if (role === ROLE.Gm) {
    return true;
  }
  return visibility === 'all';
}

/** Extract the normalized SessionInfo from Fastify request (Better Auth or signed dev persona cookie). */
export function getSessionFromRequest(request: FastifyRequest): SessionInfo | null {
  const appSession = request.appSession;

  if (appSession?.user?.id) {
    return {
      userId: appSession.user.id,
      isAnonymous: Boolean(appSession.user.isAnonymous),
      displayName: appSession.user.name,
    };
  }

  // Strictly disabled in production; requires HMAC-signed cookie in dev/test so raw values cannot spoof a userId.
  if (isDevAuthEnabled()) {
    const devUserId = verifyDevUserCookie(request.cookies?.[DEV_USER_COOKIE_NAME]);
    if (devUserId) {
      return {
        userId: devUserId,
        isAnonymous: devUserId.startsWith('anon-'),
        displayName: devUserId,
      };
    }
  }

  return null;
}

/** Resolve the viewer's campaign role and member record (gm, player, table, or null). */
export async function resolveCampaignAccess(
  db: Database,
  request: FastifyRequest,
  campaignId: string
): Promise<CampaignAccess | null> {
  const tableToken = request.cookies?.[TABLE_COOKIE_NAME];
  if (verifyTableToken(tableToken, campaignId)) {
    return {
      campaignId,
      memberId: null,
      role: ROLE.Table,
      displayName: 'Table Display',
    };
  }

  const session = getSessionFromRequest(request);
  if (!session) {
    return null;
  }

  const member = await getMemberForUser(db, campaignId, session.userId);
  if (!member) {
    return null;
  }

  return {
    campaignId,
    memberId: member.id,
    role: member.role,
    displayName: member.displayName,
  };
}
