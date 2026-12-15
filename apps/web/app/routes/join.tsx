import { getCampaignByJoinCode } from '@wo/db';
import {
  useLoaderData,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { JoinPage } from '../components/pages/JoinPage/JoinPage';
import { getAppContext } from '../context';

export async function loader({ params, context }: LoaderFunctionArgs) {
  const app = getAppContext(context as Readonly<RouterContextProvider>);
  const code = params.code ?? '';
  const campaign = await getCampaignByJoinCode(app.db, code);
  return { campaign, code };
}

/** Route module for /join/:code (WO-031). */
export default function JoinRoute() {
  const data = useLoaderData<typeof loader>();
  return <JoinPage campaign={data.campaign} code={data.code} />;
}
