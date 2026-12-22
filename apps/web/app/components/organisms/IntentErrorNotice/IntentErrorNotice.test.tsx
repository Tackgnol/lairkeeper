// @vitest-environment jsdom
import '~/i18n/config';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useMemo, useState } from 'react';
import { createRoutesStub, data } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import type { ActionErrorResult } from '~/lib/define-action';
import { IntentErrorContext } from '~/lib/intent-error';
import { IntentErrorNoticeFixture } from './IntentErrorNotice.fixture';

afterEach(cleanup);

function Screen() {
  const [error, setError] = useState<ActionErrorResult | null>(null);
  const value = useMemo(() => ({ error, report: setError }), [error]);
  return (
    <IntentErrorContext.Provider value={value}>
      <IntentErrorNoticeFixture />
    </IntentErrorContext.Provider>
  );
}

const Stub = createRoutesStub([
  {
    path: '/',
    Component: Screen,
    action: async ({ request }) =>
      (await request.formData()).get('intent') === 'refuse'
        ? data(
            { ok: false, field: 'planKey', message: 'raw', code: 'raidVoteLocked' },
            { status: 422 }
          )
        : { ok: true },
  },
]);

describe('IntentErrorNotice', () => {
  it('shows a refused fetcher action and clears it after a successful one', async () => {
    render(<Stub />);
    fireEvent.click(await screen.findByText('refuse'));
    expect((await screen.findByRole('alert')).textContent).toMatch(/Unlock your vote/);

    fireEvent.click(screen.getByText('accept'));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('shows a refused plain form', async () => {
    render(<Stub />);
    fireEvent.click(await screen.findByText('refuse form'));
    expect((await screen.findByRole('alert')).textContent).toMatch(/Unlock your vote/);
  });
});
