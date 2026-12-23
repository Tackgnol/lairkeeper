import { useTranslation } from 'react-i18next';
import { Form } from 'react-router';
import { CsrfInput } from '@atoms/CsrfInput/CsrfInput';
import { InkButton } from '@atoms/InkButton/InkButton';
import type { InvasionGmControlsProps } from './InvasionGmControls.models';

/** Header GM action buttons for an invasion: start a new party, or roll pathing or engagement and end it. */
export function InvasionGmControls({
  active,
  atSanctum,
  onPathingRoll,
  onEngagementRoll,
  onEndInvasion,
}: InvasionGmControlsProps) {
  const { t } = useTranslation();

  if (!active) {
    return (
      <Form method="post">
        <CsrfInput />
        <input type="hidden" name="intent" value="start" />
        <InkButton type="submit" variant="primary">
          {t('invasion.startHuntingParty')}
        </InkButton>
      </Form>
    );
  }

  return (
    <>
      {atSanctum ? (
        <InkButton variant="primary" onPress={onEngagementRoll}>
          {t('invasion.engagementRoll')}
        </InkButton>
      ) : (
        <InkButton variant="primary" onPress={onPathingRoll}>
          {t('invasion.pathingRollPool')}
        </InkButton>
      )}
      <InkButton variant="secondary" onPress={onEndInvasion}>
        {t('invasion.endInvasion')}
      </InkButton>
    </>
  );
}
