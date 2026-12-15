import { useTranslation } from 'react-i18next';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { WriteInLine } from '../../atoms/WriteInLine/WriteInLine';
import { Field } from '../../molecules/Field/Field';
import { CUSTOM_RACE_KEY, RACE_KEYS } from '../../../lib/races';
import type { BuildIdentityStepProps } from './BuildIdentityStep.models';
import './BuildIdentityStep.styles.css';

/** Step 2 organism of Build a Wicked One: name, keyed race picker, optional custom race, and look. */
export function BuildIdentityStep({
  name,
  raceKey,
  customRace,
  look,
  onNameChange,
  onRaceChange,
  onCustomRaceChange,
  onLookChange,
}: BuildIdentityStepProps) {
  const { t } = useTranslation();

  return (
    <>
      <Field id="build-name" label={t('build.nameLabel')}>
        <WriteInLine
          id="build-name"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder={t('build.namePlaceholder')}
          sizeVariant="heading"
        />
      </Field>

      <div>
        <h3>{t('build.raceLabel')}</h3>
        <div className="wo-build-identity__race-grid">
          {RACE_KEYS.map((key) => (
            <InkButton
              key={key}
              variant={raceKey === key ? 'primary' : 'secondary'}
              onPress={() => onRaceChange(key)}
            >
              {t(`build.races.${key}`)}
            </InkButton>
          ))}
        </div>
      </div>

      {raceKey === CUSTOM_RACE_KEY ? (
        <Field id="build-custom-race" label={t('build.customRaceLabel')}>
          <WriteInLine
            id="build-custom-race"
            value={customRace}
            onChange={(e) => onCustomRaceChange(e.target.value)}
            placeholder={t('build.customRacePlaceholder')}
          />
        </Field>
      ) : null}

      <Field id="build-look" label={t('build.lookLabel')}>
        <WriteInLine
          id="build-look"
          value={look}
          onChange={(e) => onLookChange(e.target.value)}
          placeholder={t('build.lookPlaceholder')}
        />
      </Field>
    </>
  );
}
