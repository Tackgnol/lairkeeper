import type { ROLE } from '@wo/contracts';
import {
  campaignTurn,
  commit,
  NotFoundError,
  RuleRefusedError,
  type CampaignTurn,
  type CommitContext,
} from '@wo/db';
import { data, type ActionFunctionArgs, type RouterContextProvider } from 'react-router';
import { z } from 'zod';
import {
  getAppContext,
  getCampaignAccess,
  type AppLoadContext,
  type CampaignAccess,
} from '~/context';
import type { ActionErrorResult } from './intent-error';
import { requireRole } from './permissions';

export type ActionSuccessResult<T = unknown> = {
  ok: true;
  data?: T;
};

export type ActionResult<T = unknown> = ActionSuccessResult<T> | ActionErrorResult;

export interface ActionDefinition<TSchema extends z.ZodType, TResult = unknown> {
  role: typeof ROLE.Gm | typeof ROLE.Player;
  schema: TSchema;
  run: (ctx: {
    input: z.infer<TSchema>;
    app: AppLoadContext;
    access: CampaignAccess;
    turn: CampaignTurn;
    /** Being replaced by `turn`; removed once every mutation takes a CampaignTurn. */
    commitCtx: CommitContext;
    campaignId: string;
    params: Record<string, string | undefined>;
  }) => Promise<TResult>;
}

/** Parse FormData into a plain string/string[] record for Zod validation. */
export function formDataToObject(formData: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    if (key === '_csrf') {
      continue;
    }
    const existing = out[key];
    if (existing === undefined) {
      out[key] = value;
    } else if (Array.isArray(existing)) {
      existing.push(value);
    } else {
      out[key] = [existing, value];
    }
  }
  return out;
}

function failure(status: 400 | 422, error: Omit<ActionErrorResult, 'ok'>) {
  return data<ActionErrorResult>({ ok: false, ...error }, { status });
}

/** Build a route action dispatched by `intent` with role enforcement, Zod validation, and commit(). */
export function defineActions<TSchemas extends Record<string, z.ZodType>>(definitions: {
  [K in keyof TSchemas]: ActionDefinition<TSchemas[K], unknown>;
}) {
  return async function routeAction(args: ActionFunctionArgs) {
    const context = args.context as Readonly<RouterContextProvider>;
    const app = getAppContext(context);
    const campaignId = args.params.campaignId;
    if (!campaignId) {
      throw new Response('Not found', { status: 404 });
    }

    let access: CampaignAccess | null;
    try {
      access = getCampaignAccess(context);
    } catch {
      access = await app.access(campaignId);
    }

    const formData = await args.request.formData();
    const raw = formDataToObject(formData);
    const intent = typeof raw.intent === 'string' ? raw.intent : '';

    const handler = (
      definitions as Record<string, ActionDefinition<z.ZodType, unknown> | undefined>
    )[intent];
    if (!handler) {
      return failure(400, {
        field: 'intent',
        message: 'Unknown action intent',
        code: 'unknownIntent',
      });
    }

    const verifiedAccess = requireRole(access, handler.role);
    const parsed = handler.schema.safeParse(raw);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      const field = firstIssue?.path[0] ? String(firstIssue.path[0]) : 'form';
      return failure(422, {
        field,
        message: firstIssue?.message ?? 'Invalid input',
        code: 'invalidInput',
      });
    }

    try {
      const { result } = await commit(
        app.db,
        async (commitCtx) => {
          const turn = campaignTurn(commitCtx, campaignId, verifiedAccess);
          // Events lock the campaign last; taking it first gives every action one lock order, so none deadlock.
          await turn.lockCampaign();
          return handler.run({
            input: parsed.data,
            app,
            access: verifiedAccess,
            turn,
            commitCtx,
            campaignId,
            params: args.params,
          });
        },
        (cid, msg) => app.bus.publish(cid, msg)
      );
      // A redirect must be returned, not thrown: throwing inside run() rolls the transaction back.
      if (result instanceof Response) {
        return result;
      }
      const success: ActionSuccessResult =
        result === undefined ? { ok: true } : { ok: true, data: result };
      return success;
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw new Response('Not found', { status: 404 });
      }
      if (error instanceof RuleRefusedError) {
        return failure(422, {
          field: error.field,
          message: error.message,
          code: error.code,
        });
      }
      throw error;
    }
  };
}
