import { ROLE } from '@wo/contracts';
import { getEventsAfterSeq, type Database } from '@wo/db';
import type { FastifyInstance } from 'fastify';
import { StatusCodes } from 'http-status-codes';
import { canSeeEvent, resolveCampaignAccess } from '#lib/campaign-access';

const HEARTBEAT_MS = 25_000;

/** Register GET /api/c/:campaignId/stream SSE endpoint with Last-Event-ID replay and presence. */
export async function streamRoutes(
  fastify: FastifyInstance,
  options: { db: Database }
): Promise<void> {
  const activeClosers = new Set<() => void>();

  fastify.addHook('onClose', async () => {
    for (const closeStream of [...activeClosers]) {
      closeStream();
    }
  });

  fastify.get<{ Params: { campaignId: string } }>(
    '/api/c/:campaignId/stream',
    {
      schema: {
        params: {
          type: 'object',
          properties: {
            campaignId: { type: 'string', minLength: 1, maxLength: 64 },
          },
          required: ['campaignId'],
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { campaignId } = request.params;
      const access = await resolveCampaignAccess(options.db, request, campaignId);
      if (!access) {
        return reply.code(StatusCodes.NOT_FOUND).send({ error: 'Not found' });
      }

      reply.hijack();
      const raw = reply.raw;
      raw.writeHead(StatusCodes.OK, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });

      const writeFrame = (eventName: string, data: unknown, id?: number): void => {
        if (raw.writableEnded) {
          return;
        }
        if (id !== undefined) {
          raw.write(`id: ${id}\n`);
        }
        raw.write(`event: ${eventName}\n`);
        raw.write(`data: ${JSON.stringify(data)}\n\n`);
      };

      raw.write(': connected\n\n');

      const disconnectPresence = access.memberId
        ? fastify.campaignBus.connectPresence(campaignId, access.memberId)
        : null;

      let unsubscribe: (() => void) | null = null;
      let heartbeat: ReturnType<typeof setInterval> | null = null;
      let cleaned = false;

      const cleanup = () => {
        if (cleaned) {
          return;
        }
        cleaned = true;
        if (heartbeat) {
          clearInterval(heartbeat);
        }
        unsubscribe?.();
        disconnectPresence?.();
        activeClosers.delete(closeForShutdown);
      };

      const closeForShutdown = () => {
        cleanup();
        if (!raw.writableEnded) {
          raw.end();
        }
      };

      activeClosers.add(closeForShutdown);
      request.raw.on('close', cleanup);
      request.raw.on('error', cleanup);

      writeFrame('presence.snapshot', {
        presence: fastify.campaignBus.presenceSnapshot(campaignId),
      });

      const lastEventIdHeader = request.headers['last-event-id'];
      const rawLastId = Array.isArray(lastEventIdHeader)
        ? lastEventIdHeader[0]
        : lastEventIdHeader;
      const lastSeq = rawLastId ? Number(rawLastId) : NaN;

      if (Number.isFinite(lastSeq) && lastSeq >= 0) {
        try {
          const missed = await getEventsAfterSeq(
            options.db,
            campaignId,
            lastSeq,
            access.role === ROLE.Gm
          );
          for (const row of missed) {
            writeFrame(
              'campaign.event',
              {
                seq: Number(row.seq),
                type: row.type,
                visibility: row.visibility,
              },
              Number(row.seq)
            );
          }
        } catch (err) {
          request.log.error({ err, campaignId }, 'Failed to replay missed SSE events');
          closeForShutdown();
          return;
        }
      }

      if (cleaned) {
        return;
      }

      unsubscribe = fastify.campaignBus.subscribe(campaignId, (message) => {
        if (message.kind === 'event') {
          if (!canSeeEvent(message.event.visibility, access.role)) {
            return;
          }
          writeFrame('campaign.event', message.event, message.event.seq);
          return;
        }
        if (message.kind === 'presence') {
          writeFrame('presence.update', {
            memberId: message.memberId,
            connected: message.connected,
          });
        }
      });

      heartbeat = setInterval(() => {
        if (!raw.writableEnded) {
          raw.write(': heartbeat\n\n');
        }
      }, HEARTBEAT_MS);
    }
  );
}
