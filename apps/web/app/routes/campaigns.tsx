import { createCampaign, listUserCampaigns } from '@wo/db';
import {
  redirect,
  useActionData,
  useLoaderData,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { CampaignsPage } from '../components/pages/CampaignsPage/CampaignsPage';
import { createCampaignSchema } from '../components/pages/CampaignsPage/CampaignsPage.schemas';
import { getAppContext } from '../context';

export async function loader({ context }: LoaderFunctionArgs) {
  const app = getAppContext(context as Readonly<RouterContextProvider>);
  if (!app.session) {
    return { campaigns: [], signedIn: false };
  }
  const rows = await listUserCampaigns(app.db, app.session.userId);
  return { campaigns: rows, signedIn: true };
}

export async function action({ request, context }: ActionFunctionArgs) {
  const app = getAppContext(context as Readonly<RouterContextProvider>);
  if (!app.session) {
    return { error: 'campaigns.signInRequired' };
  }
  const formData = await request.formData();
  const parsed = createCampaignSchema.safeParse({
    name: formData.get('name'),
    themeKey: formData.get('themeKey'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'campaigns.invalidDetails' };
  }
  const created = await createCampaign(
    app.db,
    {
      authUserId: app.session.userId,
      displayName: app.session.displayName ?? 'GM',
      name: parsed.data.name,
      themeKey: parsed.data.themeKey,
    },
    (cid, msg) => app.bus.publish(cid, msg)
  );
  return redirect(`/c/${created.campaignId}/setup`);
}

/** Route module for /campaigns (WO-031). */
export default function CampaignsRoute() {
  const data = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  return (
    <CampaignsPage
      campaigns={data.campaigns}
      signedIn={data.signedIn}
      actionError={actionData?.error ?? null}
    />
  );
}
