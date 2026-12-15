import { useTranslation } from 'react-i18next';
import { InkClock } from '../../atoms/InkClock/InkClock';
import { Token } from '../../atoms/Token/Token';
import { PipTrack } from '../../molecules/PipTrack/PipTrack';
import { RuledList } from '../../molecules/RuledList/RuledList';
import { RuledRow } from '../../molecules/RuledRow/RuledRow';
import type { CycleClocksSectionProps } from './CycleClocksSection.models';
import './CycleClocksSection.styles.css';

/** Hoard summary, master plan progress pips, and active campaign clocks sidebar on the cycle dashboard. */
export function CycleClocksSection({
  hoardGold,
  themeKey,
  dungeonTier,
  masterPlanCompleted,
  masterPlanTotal,
  clocks,
}: CycleClocksSectionProps) {
  const { t } = useTranslation();

  return (
    <>
      <section>
        <div className="wo-cycle-clocks__hoard">
          <Token file="tok-hoard.png" alt={t('cycle.hoardAlt')} size="xl" />
          <div>
            <div className="wo-cycle-clocks__hoard-num">
              {t('cycle.hoardLabel', { gold: hoardGold })}
            </div>
            <div className="wo-subtitle">
              {t('cycle.hoardSub', { theme: themeKey, tier: dungeonTier })}
            </div>
          </div>
        </div>
        <div className="wo-cycle-clocks__plan">
          <PipTrack
            label={t('setup.masterPlan')}
            max={masterPlanTotal}
            value={masterPlanCompleted}
            size="lg"
          />
        </div>
      </section>

      <section>
        <h2>{t('cycle.clocksTitle')}</h2>
        <RuledList>
          {clocks.map((clock) => (
            <RuledRow key={clock.id}>
              <div className="wo-cycle-clocks__row">
                <InkClock name={clock.name} size={clock.size} filled={clock.filled} diameter="md" />
                <div>
                  <strong>{clock.name}</strong>
                  <div className="wo-subtitle">
                    {clock.subtitle} ·{' '}
                    {t('character.clockProgress', { filled: clock.filled, size: clock.size })}
                  </div>
                </div>
              </div>
              {clock.iconFile ? <Token file={clock.iconFile} alt="" size="md" /> : null}
            </RuledRow>
          ))}
        </RuledList>
      </section>
    </>
  );
}
