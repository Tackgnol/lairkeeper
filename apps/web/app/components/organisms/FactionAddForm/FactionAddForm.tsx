import { useTranslation } from 'react-i18next';
import { Form } from 'react-router';
import { CsrfInput } from '../../atoms/CsrfInput/CsrfInput';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { InkSelect } from '../../atoms/InkSelect/InkSelect';
import { WriteInLine } from '../../atoms/WriteInLine/WriteInLine';
import { Field } from '../../molecules/Field/Field';
import type { FactionAddFormProps } from './FactionAddForm.models';
import {
  buildAlignmentOptions,
  buildFactionTierOptions,
  DEFAULT_FACTION_ALIGNMENT,
  DEFAULT_FACTION_TIER,
} from './FactionAddForm.utils';

/** Inline GM form for adding a new sandbox faction and goal clock (WO-066). */
export function FactionAddForm({ onSubmitted }: FactionAddFormProps) {
  const { t } = useTranslation();
  const alignmentOptions = buildAlignmentOptions((alignment) =>
    t(`factions.alignments.${alignment}`)
  );
  const tierOptions = buildFactionTierOptions((tier) => t('factions.tierOption', { tier }));

  return (
    <Form method="post" className="wo-factions__add-form" onSubmit={onSubmitted}>
      <CsrfInput />
      <input type="hidden" name="intent" value="add-faction" />
      <Field id="new-fac-name" label={t('factions.nameLabel')}>
        <WriteInLine
          id="new-fac-name"
          name="name"
          placeholder={t('factions.namePlaceholder')}
          required
        />
      </Field>
      <Field id="new-fac-align" label={t('factions.alignmentLabel')}>
        <InkSelect
          id="new-fac-align"
          name="alignment"
          defaultValue={DEFAULT_FACTION_ALIGNMENT}
          options={alignmentOptions}
        />
      </Field>
      <Field id="new-fac-tier" label={t('factions.tierLabel')}>
        <InkSelect
          id="new-fac-tier"
          name="tier"
          defaultValue={String(DEFAULT_FACTION_TIER)}
          options={tierOptions}
        />
      </Field>
      <Field id="new-fac-clock" label={t('factions.clockLabel')}>
        <WriteInLine
          id="new-fac-clock"
          name="clockName"
          placeholder={t('factions.clockPlaceholder')}
          required
        />
      </Field>
      <InkButton type="submit" variant="primary">
        {t('actions.save')}
      </InkButton>
    </Form>
  );
}
