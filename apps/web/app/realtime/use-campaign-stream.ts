import {
  EventStreamContentType,
  fetchEventSource,
} from '@microsoft/fetch-event-source';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useRevalidator } from 'react-router';

export type StreamStatus = 'idle' | 'connecting' | 'open' | 'rate_limited' | 'error';

export interface PresenceContextValue {
  presence: Record<string, boolean>;
  status: StreamStatus;
  reconnect: () => void;
}

export const PresenceContext = createContext<PresenceContextValue>({
  presence: {},
  status: 'idle',
  reconnect: () => {},
});

const BACKOFF_MS = [1000, 2000, 5000, 10000] as const;

class RateLimitedStreamError extends Error {}
class FatalStreamError extends Error {}

/** Connect to /api/c/:campaignId/stream via fetch-event-source, revalidate on events, and never retry 429. */
export function useCampaignStream(campaignId: string | undefined, enabled = true): PresenceContextValue {
  const revalidator = useRevalidator();
  const revalidatorRef = useRef(revalidator);
  useEffect(() => {
    revalidatorRef.current = revalidator;
  }, [revalidator]);

  const [status, setStatus] = useState<StreamStatus>('idle');
  const [presence, setPresence] = useState<Record<string, boolean>>({});
  const [attemptEpoch, setAttemptEpoch] = useState(0);
  const lastSeqRef = useRef<number | null>(null);
  const retryCountRef = useRef(0);

  const reconnect = useCallback(() => {
    retryCountRef.current = 0;
    setAttemptEpoch((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!enabled || !campaignId || typeof window === 'undefined') {
      return;
    }

    const controller = new AbortController();
    let active = true;

    const connect = async () => {
      setStatus('connecting');
      const headers: Record<string, string> = {};
      if (lastSeqRef.current !== null) {
        headers['Last-Event-ID'] = String(lastSeqRef.current);
      }

      try {
        await fetchEventSource(`/api/c/${campaignId}/stream`, {
          credentials: 'include',
          headers,
          signal: controller.signal,
          openWhenHidden: true,
          async onopen(response) {
            if (response.status === 429) {
              throw new RateLimitedStreamError('Rate limited');
            }
            const contentType = response.headers.get('content-type') ?? '';
            if (response.ok && contentType.startsWith(EventStreamContentType)) {
              retryCountRef.current = 0;
              if (active) {
                setStatus('open');
              }
              return;
            }
            throw new FatalStreamError(`Stream failed: ${response.status}`);
          },
          onmessage(message) {
            if (!active) {
              return;
            }
            if (message.event === 'presence.snapshot') {
              try {
                const parsed = JSON.parse(message.data) as { presence?: Record<string, boolean> };
                if (parsed.presence) {
                  setPresence(parsed.presence);
                }
              } catch {
                // Ignore malformed presence frame
              }
              return;
            }
            if (message.event === 'presence.update') {
              try {
                const parsed = JSON.parse(message.data) as { memberId?: string; connected?: boolean };
                if (typeof parsed.memberId === 'string' && typeof parsed.connected === 'boolean') {
                  setPresence((prev) => ({ ...prev, [parsed.memberId!]: parsed.connected! }));
                }
              } catch {
                // Ignore malformed presence frame
              }
              return;
            }
            if (message.event === 'campaign.event') {
              try {
                const parsed = JSON.parse(message.data) as { seq?: number };
                if (typeof parsed.seq === 'number') {
                  const prevSeq = lastSeqRef.current;
                  lastSeqRef.current = parsed.seq;
                  if (prevSeq !== null && parsed.seq > prevSeq + 1) {
                    revalidatorRef.current.revalidate();
                    return;
                  }
                }
              } catch {
                // Fall through to revalidate
              }
              revalidatorRef.current.revalidate();
            }
          },
          onerror(err) {
            if (err instanceof RateLimitedStreamError) {
              if (active) {
                setStatus('rate_limited');
              }
              throw err;
            }
            if (err instanceof FatalStreamError) {
              if (active) {
                setStatus('error');
              }
              throw err;
            }
            if (active) {
              setStatus('error');
            }
            const delay =
              BACKOFF_MS[Math.min(retryCountRef.current, BACKOFF_MS.length - 1)] ?? 10000;
            retryCountRef.current += 1;
            return delay;
          },
        });
      } catch {
        // Terminal error already reflected in status
      }
    };

    void connect();

    return () => {
      active = false;
      controller.abort();
    };
  }, [campaignId, enabled, attemptEpoch]);

  return { presence, status, reconnect };
}

/** Read live member online status from the campaign stream context. */
export function usePresence(): PresenceContextValue {
  return useContext(PresenceContext);
}
