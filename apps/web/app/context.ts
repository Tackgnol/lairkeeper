import type { RealtimeMessage, Role } from '@wo/contracts';
import type { Database } from '@wo/db';
import type { RollPoolFn } from '@wo/rules';
import { createContext, type RouterContextProvider } from 'react-router';

export interface SessionInfo {
  userId: string;
  isAnonymous: boolean;
  displayName?: string;
}

export interface CampaignAccess {
  campaignId: string;
  memberId: string | null;
  role: Role;
  displayName: string;
}

export interface CampaignBusLike {
  publish(campaignId: string, event: RealtimeMessage): void;
}

export interface AppLoadContext {
  session: SessionInfo | null;
  clientIp: string;
  db: Database;
  bus: CampaignBusLike;
  roll: RollPoolFn;
  csrfToken: string;
  createTableToken: (campaignId: string) => string;
  access: (campaignId: string) => Promise<CampaignAccess | null>;
}

export const appContextKey = createContext<AppLoadContext>();
export const campaignAccessKey = createContext<CampaignAccess>();

/** Read the Fastify-supplied request context from React Router's RouterContextProvider. */
export function getAppContext(context: Readonly<RouterContextProvider>): AppLoadContext {
  return context.get(appContextKey);
}

/** Read the verified campaign access object populated by the campaign layout middleware. */
export function getCampaignAccess(context: Readonly<RouterContextProvider>): CampaignAccess {
  return context.get(campaignAccessKey);
}
