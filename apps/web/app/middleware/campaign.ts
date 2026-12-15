import type { MiddlewareFunction } from 'react-router';
import { campaignAccessKey, getAppContext } from '../context';

/** Campaign layout middleware enforcing membership or signed table cookie (404 on stranger). */
export const campaignAccessMiddleware: MiddlewareFunction<Response> = async (
  { params, context },
  next
) => {
  const campaignId = params.campaignId;
  if (!campaignId) {
    throw new Response('Not found', { status: 404 });
  }
  const app = getAppContext(context);
  const access = await app.access(campaignId);
  if (!access) {
    throw new Response('Not found', { status: 404 });
  }
  context.set(campaignAccessKey, access);
  return next();
};
