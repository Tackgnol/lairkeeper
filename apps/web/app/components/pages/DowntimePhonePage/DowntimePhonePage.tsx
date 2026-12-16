import { cycleStepKeyAt } from '@wo/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Form } from 'react-router';
import { useGrimoireMoment } from '../../../lib/grimoire';
import { CsrfInput } from '../../atoms/CsrfInput/CsrfInput';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { InkClock } from '../../atoms/InkClock/InkClock';
import { WriteInLine } from '../../atoms/WriteInLine/WriteInLine';
import { Field } from '../../molecules/Field/Field';
import { RuledList } from '../../molecules/RuledList/RuledList';
import { RuledRow } from '../../molecules/RuledRow/RuledRow';
import { PhoneTabs } from '../../organisms/PhoneTabs/PhoneTabs';
import { PhoneShell } from '../../templates/PhoneShell/PhoneShell';
import type { DowntimePhonePageProps } from './DowntimePhonePage.models';
import './DowntimePhonePage.styles.css';

/** Mobile downtime pick screen supporting all 7 activities, project clocks, and extra granted slots (WO-074). */
export function DowntimePhonePage({
  layout,
  character,
  activities,
  clocks,
}: DowntimePhonePageProps) {
  const { t } = useTranslation();
  const [activity, setActivity] = useState(
    () => character?.downtimeActivity ?? activities[0]?.key ?? ''
  );

  useGrimoireMoment({
    screen: 'downtime',
    step: cycleStepKeyAt(layout.currentCycleStep),
    state: activity ? { activity } : undefined,
  });

  return (
    <PhoneShell
      header={
        <div>
          <h1 className="wo-dt__title">{t('downtime.title')}</h1>
          <div className="wo-dt__sub">
            {t('downtime.headerMeta', {
              name: character?.name ?? layout.displayName,
              cycle: layout.cycleNumber,
            })}
          </div>
        </div>
      }
      bottomNav={
        <PhoneTabs
          campaignId={layout.campaignId}
          currentPath={`/c/${layout.campaignId}/downtime`}
          currentCycleStep={layout.currentCycleStep}
          playersVoteOnRaids={layout.playersVoteOnRaids}
          hasActiveInvasion={layout.hasActiveInvasion}
          pendingDutyRequestId={layout.pendingDutyRequestId}
        />
      }
    >
      {!character ? (
        <p>{t('downtime.needCharacter')}</p>
      ) : (
        <>
          <section>
            <h2 className="wo-dt__heading">{t('downtime.activity')}</h2>
            <div className="wo-dt__grid">
              {activities.map((act) => (
                <InkButton
                  key={act.key}
                  variant={activity === act.key ? 'primary' : 'secondary'}
                  onPress={() => setActivity(act.key)}
                >
                  {act.name}
                </InkButton>
              ))}
            </div>
          </section>

          {character.extraSlots.length > 0 ? (
            <section className="wo-dt__extra">
              <strong>{t('downtime.extraSlotsLabel')}</strong> {character.extraSlots.join(', ')}
            </section>
          ) : null}

          <Form
            key={`${character.downtimeActivity ?? 'none'}:${character.downtimeDetail}`}
            method="post"
            className="wo-dt__form"
          >
            <CsrfInput />
            <input type="hidden" name="intent" value="choose-downtime" />
            <input type="hidden" name="activity" value={activity} />

            <Field id="dt-detail" label={t('downtime.detail')}>
              <WriteInLine
                id="dt-detail"
                name="detail"
                defaultValue={character.downtimeDetail}
                placeholder={t('downtime.detailPlaceholder')}
              />
            </Field>

            <Field id="dt-new-clock" label={t('downtime.newClockLabel')}>
              <WriteInLine
                id="dt-new-clock"
                name="newClockName"
                defaultValue=""
                placeholder={t('downtime.newClockPlaceholder')}
              />
            </Field>

            <InkButton type="submit" variant="primary" fullWidth>
              {t('downtime.saveChoice')}
            </InkButton>
          </Form>

          {character.downtimeActivity ? (
            <Form method="post">
              <CsrfInput />
              <input type="hidden" name="intent" value="clear-downtime" />
              <InkButton type="submit" variant="secondary" fullWidth>
                {t('downtime.clearChoice')}
              </InkButton>
            </Form>
          ) : null}

          {clocks.length > 0 ? (
            <section>
              <h2 className="wo-dt__heading">{t('downtime.projectClock')}</h2>
              <RuledList>
                {clocks.map((clock) => (
                  <RuledRow key={clock.id}>
                    <div className="wo-dt__clock-row">
                      <InkClock
                        name={clock.name}
                        size={clock.size}
                        filled={clock.filled}
                        diameter="sm"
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
            </section>
          ) : null}
        </>
      )}
    </PhoneShell>
  );
}
