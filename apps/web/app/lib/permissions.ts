import { ROLE, type EventVisibility, type Role } from '@wo/contracts';
import type { CampaignAccess } from '../context';

/** Enforce a required campaign role; responds 404 (never 403) so campaign details do not leak. */
export function requireRole(
  access: CampaignAccess | null,
  required: 'gm' | 'player'
): CampaignAccess {
  if (!access) {
    throw new Response('Not found', { status: 404 });
  }
  if (access.role === ROLE.Table) {
    throw new Response('Not found', { status: 404 });
  }
  if (required === ROLE.Gm && access.role !== ROLE.Gm) {
    throw new Response('Not found', { status: 404 });
  }
  return access;
}

/** Return true if a viewer with the given role is permitted to see an event with visibility. */
export function canSee(visibility: EventVisibility, role: Role): boolean {
  return role === ROLE.Gm || visibility === 'all';
}
