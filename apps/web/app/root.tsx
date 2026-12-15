import '@fontsource/alegreya-sans/400.css';
import '@fontsource/alegreya-sans/500.css';
import '@fontsource/alegreya-sans/700.css';
import '@fontsource/grenze-gotisch/600.css';
import '@fontsource/grenze-gotisch/700.css';
import './styles/tokens.css';
import './styles/base.css';
import './i18n/config';

import { useEffect } from 'react';
import {
  Outlet,
  useLoaderData,
  type LoaderFunctionArgs,
  type RouterContextProvider,
} from 'react-router';
import { RootErrorBoundary } from './components/templates/RootErrorBoundary/RootErrorBoundary';
import { RootLayout } from './components/templates/RootLayout/RootLayout';
import { getAppContext } from './context';
import { restorePreferredLanguage } from './i18n/config';
import { CsrfContext } from './lib/csrf';

export { RootLayout as Layout, RootErrorBoundary as ErrorBoundary };

export async function loader({ context }: LoaderFunctionArgs) {
  const app = getAppContext(context as Readonly<RouterContextProvider>);
  return {
    csrfToken: app.csrfToken,
    session: app.session,
  };
}

/** Root React Router 8 component providing CSRF token and client language restoration. */
export default function App() {
  const data = useLoaderData<typeof loader>();

  useEffect(() => {
    restorePreferredLanguage();
  }, []);

  return (
    <CsrfContext.Provider value={data.csrfToken}>
      <Outlet />
    </CsrfContext.Provider>
  );
}
