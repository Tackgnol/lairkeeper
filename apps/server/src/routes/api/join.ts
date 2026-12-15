import { joinCampaignByCode, type Database } from '@wo/db';
import type { FastifyInstance } from 'fastify';
import { StatusCodes } from 'http-status-codes';
import { z } from 'zod';
import {
  DEV_USER_COOKIE_NAME,
  getSessionFromRequest,
  isDevAuthEnabled,
  signDevUserCookie,
} from '#lib/campaign-access';

const joinBodySchema = z.object({
  code: z.string().min(4).max(16),
  displayName: z.string().trim().min(1).max(60).optional(),
});

/** Register POST /api/join with 20/hour per-clientIp rate limit and anonymous session bootstrap. */
export async function joinRoutes(
  fastify: FastifyInstance,
  options: { db: Database; joinRateLimitMax?: number }
): Promise<void> {
  const maxJoins = options.joinRateLimitMax ?? 20;

  const errorResponseSchema = {
    type: 'object',
    properties: { error: { type: 'string' } },
    required: ['error'],
    additionalProperties: false,
  } as const;

  fastify.post(
    '/api/join',
    {
      bodyLimit: 4096,
      config: {
        rateLimit: {
          max: maxJoins,
          timeWindow: '1 hour',
        },
      },
      schema: {
        response: {
          [StatusCodes.OK]: {
            type: 'object',
            properties: {
              campaignId: { type: 'string' },
              memberId: { type: 'string' },
              existing: { type: 'boolean' },
            },
            required: ['campaignId', 'memberId', 'existing'],
            additionalProperties: false,
          },
          [StatusCodes.BAD_REQUEST]: errorResponseSchema,
          [StatusCodes.UNAUTHORIZED]: errorResponseSchema,
          [StatusCodes.NOT_FOUND]: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const parsed = joinBodySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(StatusCodes.BAD_REQUEST).send({ error: 'Invalid join code' });
      }

      let session = getSessionFromRequest(request);

      if (!session) {
        const authApi = fastify.auth?.api;

        if (authApi?.signInAnonymous) {
          const anonResponse = await authApi.signInAnonymous({
            headers: new Headers(request.headers as Record<string, string>),
            asResponse: true,
          });
          const setCookies = anonResponse.headers.getSetCookie
            ? anonResponse.headers.getSetCookie()
            : [];
          if (setCookies.length > 0) {
            reply.header('set-cookie', setCookies);
          }
          if (anonResponse.ok) {
            const anonData = (await anonResponse.json()) as {
              user?: { id: string; name?: string };
            };
            if (anonData.user?.id) {
              session = {
                userId: anonData.user.id,
                isAnonymous: true,
                displayName: anonData.user.name,
              };
            }
          }
        }

        if (!session && isDevAuthEnabled()) {
          const anonId = `anon-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
          reply.setCookie(DEV_USER_COOKIE_NAME, signDevUserCookie(anonId), {
            path: '/',
            httpOnly: true,
            sameSite: 'lax',
            maxAge: 30 * 24 * 60 * 60,
          });
          session = { userId: anonId, isAnonymous: true, displayName: 'New Wicked One' };
        }
      }

      if (!session) {
        return reply.code(StatusCodes.UNAUTHORIZED).send({ error: 'Could not establish session' });
      }

      const joined = await joinCampaignByCode(
        options.db,
        {
          joinCode: parsed.data.code,
          authUserId: session.userId,
          displayName: parsed.data.displayName ?? session.displayName ?? 'Wicked One',
        },
        (campaignId, msg) => fastify.campaignBus.publish(campaignId, msg)
      );

      if (!joined) {
        return reply.code(StatusCodes.NOT_FOUND).send({ error: 'Campaign not found' });
      }

      return reply.code(StatusCodes.OK).send({
        campaignId: joined.campaignId,
        memberId: joined.memberId,
        existing: joined.existing,
      });
    }
  );
}
