import type { FastifyInstance } from 'fastify';
import { StatusCodes } from 'http-status-codes';
import {
  DEV_USER_COOKIE_NAME,
  TABLE_COOKIE_NAME,
  isDevAuthEnabled,
  signDevUserCookie,
  verifyTableToken,
} from '#lib/campaign-access';

/** Register signed table-view link activation and dev persona switcher routes. */
export async function tableRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get<{ Params: { campaignId: string; token: string } }>(
    '/api/c/:campaignId/table/:token',
    {
      config: {
        rateLimit: {
          max: 30,
          timeWindow: '1 minute',
        },
      },
      schema: {
        params: {
          type: 'object',
          properties: {
            campaignId: { type: 'string', minLength: 1, maxLength: 64 },
            token: { type: 'string', minLength: 10, maxLength: 256 },
          },
          required: ['campaignId', 'token'],
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { campaignId, token } = request.params;
      if (!verifyTableToken(token, campaignId)) {
        return reply.code(StatusCodes.NOT_FOUND).send({ error: 'Not found' });
      }

      reply.setCookie(TABLE_COOKIE_NAME, token, {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 12 * 60 * 60,
      });

      return reply.redirect(`/c/${campaignId}/cycle`);
    }
  );

  // Dev/test persona switch helper so local sessions & Playwright E2E can switch GM/player/table.
  if (isDevAuthEnabled()) {
    fastify.get<{ Querystring: { userId?: string; redirect?: string; clearTable?: string } }>(
      '/api/dev/persona',
      {
        schema: {
          querystring: {
            type: 'object',
            properties: {
              userId: { type: 'string', minLength: 1, maxLength: 128 },
              redirect: { type: 'string', maxLength: 512 },
              clearTable: { type: 'string', enum: ['0', '1'] },
            },
            additionalProperties: false,
          },
        },
      },
      async (request, reply) => {
        const { userId, redirect, clearTable } = request.query;
        if (clearTable === '1' || userId) {
          reply.clearCookie(TABLE_COOKIE_NAME, { path: '/' });
        }
        if (userId) {
          reply.setCookie(DEV_USER_COOKIE_NAME, signDevUserCookie(userId), {
            path: '/',
            httpOnly: true,
            sameSite: 'lax',
            maxAge: 30 * 24 * 60 * 60,
          });
        }
        const safeRedirect =
          redirect && redirect.startsWith('/') && !redirect.startsWith('//') ? redirect : '/';
        return reply.redirect(safeRedirect);
      }
    );
  }
}
