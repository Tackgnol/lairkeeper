import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Form, useSubmit } from 'react-router';
import { CsrfInput } from '@atoms/CsrfInput/CsrfInput';
import { InkButton } from '@atoms/InkButton/InkButton';
import { TickBox } from '@atoms/TickBox/TickBox';
import { WriteInLine } from '@atoms/WriteInLine/WriteInLine';
import { Field } from '@molecules/Field/Field';
import type { ResolveRaidFormValues } from '~/lib/route-schemas';
import type { RaidResolveFormProps } from './RaidResolveForm.models';
import './RaidResolveForm.styles.css';

/** GM form that resolves the open raid, showing the loot dice that will be saved. */
export function RaidResolveForm({ form, lootTotal, goodLootSources }: RaidResolveFormProps) {
  const { t } = useTranslation();
  const submit = useSubmit();

  const onValid = (_values: ResolveRaidFormValues, event?: React.BaseSyntheticEvent) => {
    if (event?.target instanceof HTMLFormElement) {
      submit(event.target, { method: 'post' });
    }
  };

  return (
    <Form method="post" className="wo-raid-resolve" onSubmit={form.handleSubmit(onValid)} noValidate>
      <CsrfInput />
      <input type="hidden" name="intent" value="resolve-raid" />
      <input type="hidden" name="goodLootGrabbed" value={String(goodLootSources)} />
      <Controller
        control={form.control}
        name="adventurersTakenOut"
        render={({ field: { ref, value, ...field }, fieldState }) => (
          <Field
            id="raid-taken-out"
            label={t('raid.adventurersTakenOut')}
            error={fieldState.error ? t('errors.invalidInput') : undefined}
          >
            <WriteInLine
              id="raid-taken-out"
              type="number"
              inputRef={ref}
              value={String(value)}
              {...field}
            />
          </Field>
        )}
      />
      <Controller
        control={form.control}
        name="succeeded"
        render={({ field }) => (
          <TickBox
            label={t('raid.succeeded')}
            name={field.name}
            value="true"
            isSelected={field.value}
            onChange={field.onChange}
          />
        )}
      />
      <InkButton type="submit" variant="secondary" fullWidth>
        {t('raid.resolveWithLoot', { total: lootTotal })}
      </InkButton>
    </Form>
  );
}
