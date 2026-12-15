import net from 'node:net';
import type { FastifyRequest } from 'fastify';

const trustedProxyPeers = new net.BlockList();
trustedProxyPeers.addSubnet('127.0.0.0', 8, 'ipv4');
trustedProxyPeers.addSubnet('10.0.0.0', 8, 'ipv4');
trustedProxyPeers.addSubnet('172.16.0.0', 12, 'ipv4');
trustedProxyPeers.addSubnet('192.168.0.0', 16, 'ipv4');
trustedProxyPeers.addAddress('::1', 'ipv6');
trustedProxyPeers.addSubnet('fc00::', 7, 'ipv6');

function normalizePeerIp(raw: string | undefined): string {
  if (!raw) {
    return '';
  }
  const trimmed = raw.trim();
  if (trimmed.toLowerCase().startsWith('::ffff:')) {
    const mapped = trimmed.slice(7);
    if (net.isIPv4(mapped)) {
      return mapped;
    }
  }
  return trimmed;
}

/** Check whether a socket peer address belongs to a private or loopback range (Caddy/Docker). */
export function isPrivateOrLoopbackPeer(peerAddress: string | undefined): boolean {
  const ip = normalizePeerIp(peerAddress);
  const kind = net.isIP(ip);
  if (kind === 4) {
    return trustedProxyPeers.check(ip, 'ipv4');
  }
  if (kind === 6) {
    return trustedProxyPeers.check(ip, 'ipv6');
  }
  return false;
}

/** Extract the real client IP per STD-001: CF-Connecting-IP only when peer is private/loopback. */
export function clientIp(request: FastifyRequest): string {
  const peer = request.socket?.remoteAddress ?? request.ip;
  if (isPrivateOrLoopbackPeer(peer)) {
    const header = request.headers['cf-connecting-ip'];
    const candidate = Array.isArray(header) ? header[0] : header;
    if (typeof candidate === 'string') {
      const trimmed = candidate.trim();
      if (net.isIP(trimmed) !== 0) {
        return trimmed;
      }
    }
  }
  return request.ip;
}
