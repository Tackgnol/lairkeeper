import type { FastifyInstance } from 'fastify';
import { StatusCodes } from 'http-status-codes';

/** Register GET /health returning 200 ok directly on Fastify, exempt from rate limiting. */
export async function healthRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    '/health',
    {
      config: { rateLimit: false },
      schema: {
        response: {
          [StatusCodes.OK]: {
            type: 'object',
            properties: {
              status: { type: 'string' },
            },
            required: ['status'],
            additionalProperties: false,
          },
        },
      },
    },
    async (_request, reply) => {
      return reply.code(StatusCodes.OK).send({ status: 'ok' });
    }
  );
}
