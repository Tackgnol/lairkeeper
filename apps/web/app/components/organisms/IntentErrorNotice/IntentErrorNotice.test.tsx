// @vitest-environment jsdom
import i18n from '~/i18n/config';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRoutesStub, data, Form } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { ACTION_ERROR_CODES } from '~/lib/intent-error';
import { IntentErrorProvider } from '~/lib/IntentErrorProvider';
import { useIntentSubmit } from '~/lib/use-intent-submit';
import { IntentErrorNotice } from './IntentErrorNotice';

afterEach(cleanup);

function Screen() {
  const { submitIntent } = useIntentSubmit();
  return (
    <>
      <IntentErrorNotice />
      <button onClick={() => submitIntent({ intent: 'refuse' })}>refuse</button>
      <button onClick={() => submitIntent({ intent: 'accept' })}>accept</button>
      <Form method="post">
        <button type="submit" name="intent" value="refuse">
          refuse form
        </button>
        <button type="submit" name="intent" value="accept">
          accept form
        </button>
      </Form>
    </>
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
  it.each([
    ['refuse', 'accept'],
    ['refuse form', 'accept'],
    ['refuse', 'accept form'],
    ['refuse form', 'accept form'],
  ])('shows the refusal from "%s" and clears it after "%s"', async (refuse, accept) => {
    render(
      <IntentErrorProvider>
        <Stub />
      </IntentErrorProvider>
    );
    fireEvent.click(await screen.findByText(refuse));
    expect((await screen.findByRole('alert')).textContent).toMatch(/Unlock your vote/);

    fireEvent.click(screen.getByText(accept));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it.each(['en', 'pl'])('has a %s translation for every error code', (lng) => {
    const errors = i18n.getResourceBundle(lng, 'common').errors as Record<string, string>;
    expect(Object.keys(errors).sort()).toEqual([...ACTION_ERROR_CODES].sort());
  });
});
