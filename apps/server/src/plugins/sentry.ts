import * as Sentry from '@sentry/node';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

/** Initialize GlitchTip/Sentry error reporting on the Fastify server when GLITCHTIP_DSN is set. */
export default fp(
  async function sentryPlugin(fastify: FastifyInstance) {
    const dsn = process.env.GLITCHTIP_DSN;
    if (dsn) {
      Sentry.init({
        dsn,
        environment: process.env.NODE_ENV ?? 'development',
        tracesSampleRate: 0.1,
      });
    }

    fastify.addHook('onError', async (_request, _reply, error) => {
      if (dsn) {
        Sentry.captureException(error);
      }
    });

    fastify.addHook('onClose', async () => {
      if (dsn) {
        await Sentry.flush(2000);
      }
    });
  },
  { name: 'sentry', fastify: '5.x' }
);
