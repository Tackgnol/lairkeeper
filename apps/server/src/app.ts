import '@fastify/cookie';
import formbody from '@fastify/formbody';
import { getDb, type Database } from '@wo/db';
import Fastify, { type FastifyInstance } from 'fastify';
import { StatusCodes } from 'http-status-codes';
import { createServerRoller, type ServerRollFn } from '#lib/roller';
import authPlugin from '#plugins/auth';
import busPlugin from '#plugins/bus';
import reactRouterPlugin from '#plugins/react-router';
import sentryPlugin from '#plugins/sentry';
import { joinRoutes } from '#routes/api/join';
import { streamRoutes } from '#routes/api/stream';
import { tableRoutes } from '#routes/api/table';
import { healthRoutes } from '#routes/health';

export interface BuildAppOptions {
  db?: Database;
  roll?: ServerRollFn;
  mountWeb?: boolean;
  mode?: 'development' | 'production' | 'test';
  rateLimitMax?: number;
  joinRateLimitMax?: number;
  logger?: boolean;
}

/** Build the configured Fastify 5 application (used by main.ts and inject tests). */
export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const db = options.db ?? getDb();
  const roll = options.roll ?? createServerRoller();

  // STD-001: never enable trustProxy; real visitor IP is extracted explicitly via clientIp().
  const app = Fastify({
    logger: options.logger ?? process.env.NODE_ENV !== 'test',
    trustProxy: false,
    bodyLimit: 1_048_576,
  });

  app.setErrorHandler((error: Error & { statusCode?: number; validation?: unknown }, request, reply) => {
    const statusCode = error.statusCode ?? StatusCodes.INTERNAL_SERVER_ERROR;
    if (statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) {
      request.log.error({ err: error }, 'Unhandled server error');
      const isProd = process.env.NODE_ENV === 'production';
      return reply.code(statusCode).send({
        error: isProd ? 'Internal server error' : error.message,
      });
    }
    if (error.validation) {
      return reply.code(StatusCodes.BAD_REQUEST).send({ error: 'Invalid request parameters' });
    }
    return reply.code(statusCode).send({ error: error.message });
  });

  await app.register(formbody);
  await app.register(sentryPlugin);
  await app.register(busPlugin);
  await app.register(authPlugin, { db, rateLimitMax: options.rateLimitMax });

  await app.register(healthRoutes);
  await app.register(joinRoutes, { db, joinRateLimitMax: options.joinRateLimitMax });
  await app.register(streamRoutes, { db });
  await app.register(tableRoutes);

  if (options.mountWeb !== false) {
    await app.register(reactRouterPlugin, {
      db,
      roll,
      mode: options.mode,
    });
  }

  return app;
}
