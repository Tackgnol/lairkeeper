import { Form } from 'react-router';
import { useIntentSubmit } from '~/lib/use-intent-submit';
import { IntentErrorNotice } from './IntentErrorNotice';

/** Test screen submitting accepted and refused intents through both submission paths. */
export function IntentErrorNoticeFixture() {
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
      </Form>
    </>
  );
}
