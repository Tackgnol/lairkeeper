import { getCampaignByJoinCode } from '@wo/db';
import {
  useLoaderData,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { HomePage } from '../components/pages/HomePage/HomePage';
import { getAppContext } from '../context';

const DEMO_CAMPAIGN_CODE = 'GNAW 7Q4';

export async function loader({ context }: LoaderFunctionArgs) {
  const app = getAppContext(context as Readonly<RouterContextProvider>);
  const demoEnabled =
    process.env.NODE_ENV !== 'production' && process.env.ENABLE_DEV_AUTH === '1';
  const demoCampaign = demoEnabled
    ? await getCampaignByJoinCode(app.db, DEMO_CAMPAIGN_CODE)
    : null;

  return {
    demoEnabled,
    demoCampaign,
    sessionUserId: app.session?.userId ?? null,
  };
}

/** Root home route module. */
export default function HomeRoute() {
  const data = useLoaderData<typeof loader>();
  return (
    <HomePage
      demoEnabled={data.demoEnabled}
      demoCampaign={data.demoCampaign}
      sessionUserId={data.sessionUserId}
    />
  );
}
