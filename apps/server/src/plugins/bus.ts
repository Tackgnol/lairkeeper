import type { RealtimeMessage } from '@wo/contracts';
import { setEventPublisher } from '@wo/db';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

export type CampaignBusMessage =
  | { kind: 'event'; event: RealtimeMessage }
  | { kind: 'presence'; memberId: string; connected: boolean }
  | { kind: 'presenceSnapshot'; presence: Record<string, boolean> };

export type CampaignBusHandler = (message: CampaignBusMessage) => void;

export interface CampaignEventBus {
  publish(campaignId: string, event: RealtimeMessage): void;
  subscribe(campaignId: string, handler: CampaignBusHandler): () => void;
  connectPresence(campaignId: string, memberId: string): () => void;
  presenceSnapshot(
    campaignId: string,
    memberIds?: readonly string[]
  ): Record<string, boolean>;
}

/** Create an in-memory campaign realtime bus (ported from SCVMrack party-bus, swappable for LISTEN/NOTIFY). */
export function createInMemoryCampaignBus(): CampaignEventBus {
  const subscribers = new Map<string, Set<CampaignBusHandler>>();
  const presence = new Map<string, Map<string, number>>();

  const emit = (campaignId: string, message: CampaignBusMessage): void => {
    const handlers = subscribers.get(campaignId);
    if (!handlers) {
      return;
    }
    for (const handler of [...handlers]) {
      handler(message);
    }
  };

  return {
    publish(campaignId, event) {
      emit(campaignId, { kind: 'event', event });
    },

    subscribe(campaignId, handler) {
      let handlers = subscribers.get(campaignId);
      if (!handlers) {
        handlers = new Set<CampaignBusHandler>();
        subscribers.set(campaignId, handlers);
      }
      handlers.add(handler);

      return () => {
        const current = subscribers.get(campaignId);
        if (!current) {
          return;
        }
        current.delete(handler);
        if (current.size === 0) {
          subscribers.delete(campaignId);
        }
      };
    },

    connectPresence(campaignId, memberId) {
      let campaignPresence = presence.get(campaignId);
      if (!campaignPresence) {
        campaignPresence = new Map<string, number>();
        presence.set(campaignId, campaignPresence);
      }

      const current = campaignPresence.get(memberId) ?? 0;
      campaignPresence.set(memberId, current + 1);
      if (current === 0) {
        emit(campaignId, { kind: 'presence', memberId, connected: true });
      }

      let closed = false;
      return () => {
        if (closed) {
          return;
        }
        closed = true;

        const active = presence.get(campaignId);
        if (!active) {
          return;
        }
        const nextCount = (active.get(memberId) ?? 0) - 1;
        if (nextCount > 0) {
          active.set(memberId, nextCount);
          return;
        }

        active.delete(memberId);
        if (active.size === 0) {
          presence.delete(campaignId);
        }
        emit(campaignId, { kind: 'presence', memberId, connected: false });
      };
    },

    presenceSnapshot(campaignId, memberIds) {
      const active = presence.get(campaignId);
      const snapshot: Record<string, boolean> = {};
      const ids = memberIds ?? (active ? [...active.keys()] : []);
      for (const id of ids) {
        snapshot[id] = Boolean(active?.has(id));
      }
      return snapshot;
    },
  };
}

declare module 'fastify' {
  interface FastifyInstance {
    campaignBus: CampaignEventBus;
  }
}

export default fp(
  async function campaignBusPlugin(fastify: FastifyInstance) {
    const bus = createInMemoryCampaignBus();
    fastify.decorate('campaignBus', bus);
    const publisher = (campaignId: string, message: RealtimeMessage) => {
      bus.publish(campaignId, message);
    };
    setEventPublisher(publisher);
    fastify.addHook('onClose', async () => {
      setEventPublisher(null);
    });
  },
  { name: 'campaign-bus', fastify: '5.x' }
);
