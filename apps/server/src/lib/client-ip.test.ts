import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyRequest } from 'fastify';
import { describe, expect, it } from 'vitest';
import { clientIp, isPrivateOrLoopbackPeer } from '#lib/client-ip';

function fakeRequest(
  peerAddress: string,
  headers: Record<string, string | undefined> = {},
  ip = peerAddress
): FastifyRequest {
  return {
    ip,
    headers,
    socket: { remoteAddress: peerAddress },
  } as unknown as FastifyRequest;
}

describe('STD-001 clientIp and rate-limit isolation', () => {
  it('identifies private and loopback peer addresses including IPv4-mapped IPv6', () => {
    expect(isPrivateOrLoopbackPeer('127.0.0.1')).toBe(true);
    expect(isPrivateOrLoopbackPeer('10.0.0.5')).toBe(true);
    expect(isPrivateOrLoopbackPeer('172.18.0.1')).toBe(true);
    expect(isPrivateOrLoopbackPeer('192.168.1.10')).toBe(true);
    expect(isPrivateOrLoopbackPeer('::1')).toBe(true);
    expect(isPrivateOrLoopbackPeer('fc00::1')).toBe(true);
    expect(isPrivateOrLoopbackPeer('::ffff:172.18.0.1')).toBe(true);
    expect(isPrivateOrLoopbackPeer('198.51.100.7')).toBe(false);
    expect(isPrivateOrLoopbackPeer('2001:db8::1')).toBe(false);
    expect(isPrivateOrLoopbackPeer(undefined)).toBe(false);
  });

  it('honours CF-Connecting-IP from private peers and ignores from public peers or malformed values', () => {
    expect(clientIp(fakeRequest('172.18.0.1', { 'cf-connecting-ip': '203.0.113.10' }))).toBe(
      '203.0.113.10'
    );
    expect(clientIp(fakeRequest('::ffff:127.0.0.1', { 'cf-connecting-ip': '2001:db8::9' }))).toBe(
      '2001:db8::9'
    );
    expect(clientIp(fakeRequest('198.51.100.7', { 'cf-connecting-ip': '203.0.113.10' }))).toBe(
      '198.51.100.7'
    );
    expect(clientIp(fakeRequest('172.18.0.1', { 'cf-connecting-ip': 'not-an-ip' }))).toBe(
      '172.18.0.1'
    );
    expect(clientIp(fakeRequest('172.18.0.1', {}))).toBe('172.18.0.1');
  });

  it('gives two visitors behind the same proxy independent @fastify/rate-limit buckets', async () => {
    const app = Fastify({ trustProxy: false });
    await app.register(rateLimit, {
      max: 2,
      timeWindow: '1 minute',
      keyGenerator: clientIp,
    });
    app.get('/ping', async () => ({ ok: true }));
    await app.ready();

    const a1 = await app.inject({
      method: 'GET',
      url: '/ping',
      remoteAddress: '172.18.0.1',
      headers: { 'cf-connecting-ip': '203.0.113.1' },
    });
    const a2 = await app.inject({
      method: 'GET',
      url: '/ping',
      remoteAddress: '172.18.0.1',
      headers: { 'cf-connecting-ip': '203.0.113.1' },
    });
    const a3 = await app.inject({
      method: 'GET',
      url: '/ping',
      remoteAddress: '172.18.0.1',
      headers: { 'cf-connecting-ip': '203.0.113.1' },
    });
    const b1 = await app.inject({
      method: 'GET',
      url: '/ping',
      remoteAddress: '172.18.0.1',
      headers: { 'cf-connecting-ip': '203.0.113.2' },
    });

    expect(a1.statusCode).toBe(200);
    expect(a2.statusCode).toBe(200);
    expect(a3.statusCode).toBe(429);
    expect(b1.statusCode).toBe(200);

    await app.close();
  });
});
