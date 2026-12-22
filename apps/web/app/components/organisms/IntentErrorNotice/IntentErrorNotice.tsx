import { useTranslation } from 'react-i18next';
import { useActionData } from 'react-router';
import { asActionError, useIntentError } from '~/lib/intent-error';
import './IntentErrorNotice.styles.css';

/** Announce why the last campaign action was refused, for plain forms and fetcher submissions alike. */
export function IntentErrorNotice() {
  const { t } = useTranslation();
  const { error: intentError } = useIntentError();
  const actionData = useActionData();
  const error = intentError ?? asActionError(actionData);

  if (!error) {
    return null;
  }
  return (
    <p role="alert" className="wo-intent-error">
      {t(`errors.${error.code}`, { defaultValue: error.message })}
    </p>
  );
}
