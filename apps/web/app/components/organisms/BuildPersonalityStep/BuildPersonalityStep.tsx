import { useTranslation } from 'react-i18next';
import { InkSelect } from '../../atoms/InkSelect/InkSelect';
import { WriteInLine } from '../../atoms/WriteInLine/WriteInLine';
import { Field } from '../../molecules/Field/Field';
import type { BuildPersonalityStepProps } from './BuildPersonalityStep.models';

/** Step 4 organism of Build a Wicked One: dark impulse, revelry, and vile friend. */
export function BuildPersonalityStep({
  callingKey,
  impulse,
  revelry,
  vileFriend,
  impulses,
  revelries,
  onImpulseChange,
  onRevelryChange,
  onVileFriendChange,
}: BuildPersonalityStepProps) {
  const { t } = useTranslation();

  return (
    <>
      {callingKey !== 'facestealer' ? (
        <Field id="build-impulse" label={t('build.impulseLabel')}>
          <InkSelect
            id="build-impulse"
            value={impulse}
            onValueChange={onImpulseChange}
            options={impulses.map((item) => ({ value: item, label: item }))}
          />
        </Field>
      ) : (
        <p className="wo-subtitle">{t('build.facestealerNoImpulse')}</p>
      )}

      <Field id="build-revelry" label={t('build.revelryLabel')}>
        <InkSelect
          id="build-revelry"
          value={revelry}
          onValueChange={onRevelryChange}
          options={revelries.map((item) => ({ value: item, label: item }))}
        />
      </Field>

      <Field id="build-friend" label={t('build.vileFriendLabel')}>
        <WriteInLine
          id="build-friend"
          value={vileFriend}
          onChange={(e) => onVileFriendChange(e.target.value)}
          placeholder={t('build.vileFriendPlaceholder')}
        />
      </Field>
    </>
  );
}
