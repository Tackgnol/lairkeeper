import { rpgtoolsSharedAuth } from '@tackgnol/rpgtools-shared-auth';
import * as dbSchema from '@wo/db';
import { transferMembershipsOnLink, type Database } from '@wo/db';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { clientIp } from '#lib/client-ip';

export interface AuthPluginOptions {
  db: Database;
  rateLimitMax?: number;
}

declare module 'fastify' {
  interface FastifyReply {
    generateCsrf?: () => string;
  }
}

const DEFAULT_TRUSTED_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

function envOrDefault(key: string, fallback: string): string {
  return process.env[key] || fallback;
}

/** Register @tackgnol/rpgtools-shared-auth with STD-001 clientIp rate-limit keyGenerator. */
export default fp<AuthPluginOptions>(
  async function authPlugin(fastify: FastifyInstance, options: AuthPluginOptions) {
    const publicUrl = envOrDefault('PUBLIC_URL', 'http://localhost:3000');
    const authBaseUrl = envOrDefault('AUTH_BASE_URL', `${publicUrl}/api/auth`);
    const logtoEndpoint = envOrDefault('LOGTO_ENDPOINT', 'http://localhost:3001');
    const rateLimitMax =
      options.rateLimitMax ?? (process.env.NODE_ENV === 'test' ? 10000 : 300);

    await fastify.register(rpgtoolsSharedAuth, {
      baseURL: authBaseUrl,
      database: drizzleAdapter(options.db, {
        provider: 'pg',
        schema: {
          user: dbSchema.user,
          session: dbSchema.session,
          account: dbSchema.account,
          verification: dbSchema.verification,
        },
      }),
      trustedOrigins: Array.from(new Set([...DEFAULT_TRUSTED_ORIGINS, publicUrl])),
      logto: {
        endpoint: logtoEndpoint,
        clientId: envOrDefault('LOGTO_APP_ID', 'dev-logto-app-id'),
        clientSecret: envOrDefault('LOGTO_APP_SECRET', 'dev-logto-app-secret'),
        redirectUri: envOrDefault(
          'LOGTO_REDIRECT_URI',
          `${publicUrl}/api/auth/oauth2/callback/logto`
        ),
      },
      security: {
        csrf: {
          hmacKey: envOrDefault(
            'BETTER_AUTH_SECRET',
            'dev-secret-change-me-at-least-32-chars-long'
          ),
        },
        rateLimit: {
          max: rateLimitMax,
          timeWindow: '1 minute',
          keyGenerator: clientIp,
          allowList: (request: { url: string }) =>
            request.url.startsWith('/assets/') || request.url.startsWith('/art/'),
        },
        helmet: {
          contentSecurityPolicy: {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'", "'unsafe-inline'"],
              scriptSrcAttr: ["'unsafe-inline'"],
              styleSrc: ["'self'", "'unsafe-inline'"],
              fontSrc: ["'self'", 'data:'],
              imgSrc: ["'self'", 'data:', 'blob:'],
              connectSrc: [
                "'self'",
                'ws:',
                'wss:',
                logtoEndpoint,
              ],
              frameAncestors: ["'none'"],
            },
          },
        },
      },
      onLinkAccount: async ({ anonymousUser, newUser }) => {
        const anonId = anonymousUser?.user?.id;
        const nextId = newUser?.user?.id;
        if (typeof anonId === 'string' && typeof nextId === 'string') {
          await transferMembershipsOnLink(options.db, anonId, nextId);
        }
      },
    });

    fastify.addHook('onSend', async (request, reply) => {
      if (request.url.startsWith('/api/auth/') || request.url.startsWith('/api/csrf-token')) {
        void reply.header('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      }
    });
  },
  { name: 'wo-auth', fastify: '5.x' }
);
