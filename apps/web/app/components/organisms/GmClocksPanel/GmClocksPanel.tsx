import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Form } from 'react-router';
import { CsrfInput } from '../../atoms/CsrfInput/CsrfInput';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { InkClock } from '../../atoms/InkClock/InkClock';
import { InkSelect } from '../../atoms/InkSelect/InkSelect';
import { WriteInLine } from '../../atoms/WriteInLine/WriteInLine';
import { Field } from '../../molecules/Field/Field';
import { RuledList } from '../../molecules/RuledList/RuledList';
import { RuledRow } from '../../molecules/RuledRow/RuledRow';
import type { GmClocksPanelProps } from './GmClocksPanel.models';
import './GmClocksPanel.styles.css';

const GM_CLOCK_SIZES = ['4', '6', '8'] as const;

/** Private GM clocks list with click-to-tick clocks and inline clock creation form. */
export function GmClocksPanel({ clocks, onTickClock }: GmClocksPanelProps) {
  const { t } = useTranslation();
  const [addingClock, setAddingClock] = useState(false);

  return (
    <section>
      <h2>{t('gm.yourClocks')}</h2>
      <RuledList>
        {clocks.map((clock) => (
          <RuledRow key={clock.id}>
            <div className="wo-gm-clocks__row">
              <InkClock
                name={clock.name}
                size={clock.size}
                filled={clock.filled}
                diameter="sm"
                interactive
                onTick={() => onTickClock(clock.id)}
              />
              <div>
                <strong>{clock.name}</strong>
                <div className="wo-subtitle">
                  {t('character.clockProgress', { filled: clock.filled, size: clock.size })}
                </div>
              </div>
            </div>
          </RuledRow>
        ))}
      </RuledList>
      <div className="wo-gm-clocks__trigger">
        <InkButton variant="dashed" onPress={() => setAddingClock((v) => !v)} fullWidth>
          {t('gm.addClock')}
        </InkButton>
      </div>
      {addingClock ? (
        <Form
          method="post"
          className="wo-gm-clocks__form"
          onSubmit={() => setAddingClock(false)}
        >
          <CsrfInput />
          <input type="hidden" name="intent" value="add-clock" />
          <Field id="gm-clock-name" label={t('gm.clockNameLabel')}>
            <WriteInLine
              id="gm-clock-name"
              name="name"
              placeholder={t('gm.clockNamePlaceholder')}
              required
            />
          </Field>
          <Field id="gm-clock-size" label={t('gm.clockSegmentsLabel')}>
            <InkSelect
              id="gm-clock-size"
              name="size"
              defaultValue="6"
              options={GM_CLOCK_SIZES.map((size) => ({
                value: size,
                label: t('gm.clockSegmentsOption', { count: Number(size) }),
              }))}
            />
          </Field>
          <InkButton type="submit" variant="primary">
            {t('actions.save')}
          </InkButton>
        </Form>
      ) : null}
    </section>
  );
}
