import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useActionData } from 'react-router';
import { asActionError, useIntentError } from '~/lib/intent-error';
import './IntentErrorNotice.styles.css';

/** Announce why the last campaign action was refused, for plain forms and fetcher submissions alike. */
export function IntentErrorNotice() {
  const { t } = useTranslation();
  const { error, report } = useIntentError();
  const actionData = useActionData();

  // Action data outlives later fetcher submissions, so each result is reported once instead of read on render.
  useEffect(() => {
    report(asActionError(actionData));
  }, [actionData, report]);

  if (!error) {
    return null;
  }
  return (
    <p role="alert" className="wo-intent-error">
      {t(`errors.${error.code}`, { defaultValue: error.message })}
    </p>
  );
}
