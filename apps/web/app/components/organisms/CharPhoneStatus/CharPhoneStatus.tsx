import { useTranslation } from 'react-i18next';
import { Icon } from '../../atoms/Icon/Icon';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { InkClock } from '../../atoms/InkClock/InkClock';
import { DarkHeartTrack } from '../../molecules/DarkHeartTrack/DarkHeartTrack';
import type { CharPhoneStatusProps } from './CharPhoneStatus.models';
import './CharPhoneStatus.styles.css';

const MAX_STRESS = 6;

/** Stress clock controls, interactive dark-heart track, and shock banner on the mobile sheet. */
export function CharPhoneStatus({
  stress,
  hearts,
  maxHearts,
  shockedAttribute,
  bloodied = false,
  shockInfoMark,
  bloodiedInfoMark,
  onAdjustStress,
  onToggleHeart,
}: CharPhoneStatusProps) {
  const { t } = useTranslation();

  return (
    <>
      <section className="wo-charphone-status">
        <div className="wo-charphone-status__stress">
          <InkClock name={t('character.stress')} size={MAX_STRESS} filled={stress} diameter="lg" />
          <div>
            <strong>
              {t('character.stress')} {stress}/{MAX_STRESS}
            </strong>
            <div className="wo-charphone-status__controls">
              <InkButton
                variant="secondary"
                ariaLabel={t('character.decreaseStress')}
                isDisabled={stress <= 0}
                onPress={() => onAdjustStress(-1)}
              >
                <Icon name="minus" size="sm" />
              </InkButton>
              <InkButton
                variant="secondary"
                ariaLabel={t('character.increaseStress')}
                isDisabled={stress >= MAX_STRESS}
                onPress={() => onAdjustStress(1)}
              >
                <Icon name="plus" size="sm" />
              </InkButton>
            </div>
          </div>
        </div>
        <DarkHeartTrack
          label={t('character.darkHearts')}
          maxHearts={maxHearts}
          filledHearts={hearts}
          heartSize="sm"
          interactive
          onToggleHeart={(idx) => onToggleHeart(idx + 1 === hearts ? idx : idx + 1)}
        />
      </section>

      {shockedAttribute ? (
        <div role="status" className="wo-charphone-status__shock">
          <span>{t('character.shockedBanner', { attr: shockedAttribute })}</span>
          {shockInfoMark}
        </div>
      ) : null}

      {bloodied ? (
        <div role="status" className="wo-charphone-status__shock">
          <span>{t('character.bloodied')}</span>
          {bloodiedInfoMark}
        </div>
      ) : null}
    </>
  );
}
