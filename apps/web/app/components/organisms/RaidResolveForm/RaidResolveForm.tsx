import { computeLootDice } from '@wo/rules';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Form } from 'react-router';
import { CsrfInput } from '@atoms/CsrfInput/CsrfInput';
import { InkButton } from '@atoms/InkButton/InkButton';
import { WriteInLine } from '@atoms/WriteInLine/WriteInLine';
import { Field } from '@molecules/Field/Field';
import type { RaidResolveFormProps } from './RaidResolveForm.models';
import './RaidResolveForm.styles.css';

/** GM form that resolves the open raid, previewing loot dice as adventurers taken out are counted. */
export function RaidResolveForm({ dungeonTier, targetTier, goodLootSources }: RaidResolveFormProps) {
  const { t } = useTranslation();
  const [takenOut, setTakenOut] = useState('0');
  const loot = computeLootDice({
    dungeonTier,
    targetFactionTier: targetTier,
    goodLootSources,
    adventurersTakenOut: Number(takenOut),
  });

  return (
    <Form method="post" className="wo-raid-resolve">
      <CsrfInput />
      <input type="hidden" name="intent" value="resolve-raid" />
      <input type="hidden" name="goodLootGrabbed" value={String(goodLootSources)} />
      <Field id="raid-taken-out" label={t('raid.adventurersTakenOut')}>
        <WriteInLine
          id="raid-taken-out"
          name="adventurersTakenOut"
          type="number"
          min={0}
          max={12}
          value={takenOut}
          onChange={(e) => setTakenOut(e.target.value)}
        />
      </Field>
      <InkButton type="submit" variant="secondary" fullWidth>
        {t('raid.resolveWithLoot', { total: loot.total })}
      </InkButton>
    </Form>
  );
}
