import { Links, Meta, Scripts, ScrollRestoration } from 'react-router';
import type { RootLayoutProps } from './RootLayout.models';

/** Document HTML shell for React Router 8 SSR. */
export function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <title>Lairkeeper — Wicked Ones Companion</title>
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}
