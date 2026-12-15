import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import middie from '@fastify/middie';
import fastifyStatic from '@fastify/static';
import type { Database } from '@wo/db';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import { createRequestHandler, RouterContextProvider, type ServerBuild } from 'react-router';
import {
  createTableToken,
  getSessionFromRequest,
  resolveCampaignAccess,
} from '#lib/campaign-access';
import { clientIp } from '#lib/client-ip';
import type { ServerRollFn } from '#lib/roller';

export interface ReactRouterPluginOptions {
  db: Database;
  roll: ServerRollFn;
  mode?: 'development' | 'production' | 'test';
  webRoot?: string;
}

function buildWebRequest(request: FastifyRequest): Request {
  const protocol = request.protocol || 'http';
  const host = request.headers.host || 'localhost:3000';
  const url = `${protocol}://${host}${request.url}`;

  const headers = new Headers();
  for (const [key, value] of Object.entries(request.headers)) {
    if (value === undefined) {
      continue;
    }
    if (Array.isArray(value)) {
      for (const entry of value) {
        headers.append(key, entry);
      }
    } else {
      headers.set(key, value);
    }
  }

  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD') {
    return new Request(url, { method, headers });
  }

  const contentType = headers.get('content-type') ?? '';
  let body: string | undefined;

  if (contentType.includes('application/x-www-form-urlencoded') && request.body && typeof request.body === 'object') {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(request.body as Record<string, unknown>)) {
      if (Array.isArray(v)) {
        for (const item of v) {
          params.append(k, String(item));
        }
      } else if (v !== undefined && v !== null) {
        params.append(k, String(v));
      }
    }
    body = params.toString();
  } else if (contentType.includes('application/json') && request.body !== undefined) {
    body = typeof request.body === 'string' ? request.body : JSON.stringify(request.body);
  } else if (typeof request.body === 'string') {
    body = request.body;
  }

  return new Request(url, { method, headers, body });
}

async function sendWebResponse(reply: FastifyReply, response: Response): Promise<void> {
  reply.status(response.status);

  const setCookies = response.headers.getSetCookie ? response.headers.getSetCookie() : [];
  response.headers.forEach((value, key) => {
    if (key.toLowerCase() !== 'set-cookie') {
      reply.header(key, value);
    }
  });
  if (setCookies.length > 0) {
    reply.header('set-cookie', setCookies);
  }

  if (!response.body) {
    reply.send();
    return;
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  reply.send(buffer);
}

/** Mount React Router 8 SSR inside Fastify 5 with Vite middleware in dev and static assets in prod. */
export default fp<ReactRouterPluginOptions>(
  async function reactRouterPlugin(fastify: FastifyInstance, options: ReactRouterPluginOptions) {
    const mode =
      options.mode ?? (process.env.NODE_ENV === 'development' ? 'development' : 'production');
    const webRoot =
      options.webRoot ??
      path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../web');
    const publicDir = path.join(webRoot, 'public');
    const clientBuildDir = path.join(webRoot, 'build/client');
    const serverBuildPath = path.join(webRoot, 'build/server/index.js');

    let getServerBuild: () => Promise<ServerBuild>;
    let getContextKey: () => Promise<unknown>;

    if (mode === 'development') {
      await fastify.register(middie);
      const vite = await import('vite');
      const viteServer = await vite.createServer({
        root: webRoot,
        server: { middlewareMode: true },
        appType: 'custom',
      });
      fastify.use(viteServer.middlewares);
      fastify.addHook('onClose', async () => {
        await viteServer.close();
      });

      getServerBuild = async () =>
        (await viteServer.ssrLoadModule('virtual:react-router/server-build')) as ServerBuild;
      getContextKey = async () => {
        const mod = (await viteServer.ssrLoadModule('/app/context.ts')) as {
          appContextKey: unknown;
        };
        return mod.appContextKey;
      };
    } else {
      const staticRoot = fs.existsSync(clientBuildDir) ? clientBuildDir : publicDir;
      if (fs.existsSync(staticRoot)) {
        await fastify.register(fastifyStatic, {
          root: staticRoot,
          prefix: '/',
          wildcard: false,
          index: false,
          maxAge: '1y',
          immutable: true,
        });
      }
      if (staticRoot !== publicDir && fs.existsSync(publicDir)) {
        await fastify.register(fastifyStatic, {
          root: publicDir,
          prefix: '/art/',
          decorateReply: false,
          wildcard: false,
          index: false,
          maxAge: '1y',
          immutable: true,
        });
      }

      let cachedBuild: ServerBuild | null = null;
      getServerBuild = async () => {
        if (!cachedBuild) {
          cachedBuild = (await import(pathToFileURL(serverBuildPath).href)) as ServerBuild;
        }
        return cachedBuild;
      };
      getContextKey = async () => {
        const build = (await getServerBuild()) as ServerBuild & {
          entry?: { module?: { appContextKey?: unknown } };
        };
        if (build.entry?.module?.appContextKey) {
          return build.entry.module.appContextKey;
        }
        return null;
      };
    }

    let cachedProdHandler: ReturnType<typeof createRequestHandler> | null = null;

    fastify.all('/*', async (request, reply) => {
      const build = await getServerBuild();
      const contextKey = await getContextKey();
      const handler =
        mode === 'development'
          ? createRequestHandler(build, mode)
          : (cachedProdHandler ??= createRequestHandler(build, mode));

      const csrfToken =
        typeof reply.generateCsrf === 'function' ? reply.generateCsrf() : '';

      const loadContext = {
        session: getSessionFromRequest(request),
        clientIp: clientIp(request),
        db: options.db,
        bus: fastify.campaignBus,
        roll: options.roll,
        csrfToken,
        createTableToken,
        access: (campaignId: string) => resolveCampaignAccess(options.db, request, campaignId),
      };

      const provider = new RouterContextProvider();
      if (contextKey) {
        provider.set(contextKey as Parameters<RouterContextProvider['set']>[0], loadContext);
      }

      const webRequest = buildWebRequest(request);
      const webResponse = await handler(webRequest, provider);
      await sendWebResponse(reply, webResponse);
    });
  },
  { name: 'wo-react-router', fastify: '5.x', dependencies: ['campaign-bus', 'wo-auth'] }
);
