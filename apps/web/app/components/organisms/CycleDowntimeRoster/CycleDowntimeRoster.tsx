import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Portrait } from '../../atoms/Portrait/Portrait';
import { Token } from '../../atoms/Token/Token';
import { DiceFaces } from '../../molecules/DiceFaces/DiceFaces';
import { RuledList } from '../../molecules/RuledList/RuledList';
import { RuledRow } from '../../molecules/RuledRow/RuledRow';
import type { CycleDowntimeRosterProps } from './CycleDowntimeRoster.models';
import './CycleDowntimeRoster.styles.css';

/** Downtime roster for party Wicked Ones, the imp workforce row, and latest imps roll. */
export function CycleDowntimeRoster({
  campaignId,
  characters,
  impsTrait,
  impsDowntimeDetail,
  impsAction,
  lastImpsRoll,
}: CycleDowntimeRosterProps) {
  const { t } = useTranslation();

  return (
    <section>
      <h2>{t('cycle.downtimeTitle')}</h2>
      <RuledList>
        {characters.map((ch) => {
          const statusKey = ch.downtimeDone
            ? 'done'
            : ch.downtimeActivity
              ? 'ready'
              : 'open';
          return (
            <RuledRow key={ch.id}>
              <div className="wo-cycle-roster__identity">
                <Portrait file={ch.portraitFile} alt={ch.name} size="md" />
                <div>
                  <div className="wo-cycle-roster__name">
                    <Link to={`/c/${campaignId}/characters/${ch.id}`}>
                      <strong>{ch.name}</strong>
                    </Link>
                    <Token file={ch.raceTokenFile} alt={ch.race} size="sm" />
                  </div>
                  <div className="wo-subtitle">
                    {ch.downtimeActivity
                      ? `${ch.downtimeActivity} · ${ch.downtimeDetail}`
                      : t('cycle.waitingOn', { name: ch.name })}
                  </div>
                </div>
              </div>
              <span
                className={clsx(
                  'wo-cycle-roster__status',
                  ch.downtimeDone && 'wo-cycle-roster__status--done'
                )}
              >
                {t(`cycle.downtimeStatus.${statusKey}`)}
              </span>
            </RuledRow>
          );
        })}

        <RuledRow>
          <div className="wo-cycle-roster__identity">
            <Portrait file="imp-building.png" alt={t('cycle.impsLabel')} size="md" />
            <div>
              <strong>{t('cycle.impsLabel')}</strong>
              <div className="wo-subtitle">
                {impsTrait} · {impsDowntimeDetail || t('cycle.impsReady')}
              </div>
            </div>
          </div>
          {impsAction}
        </RuledRow>
      </RuledList>

      {lastImpsRoll ? (
        <div className="wo-cycle-roster__imps-roll">
          <DiceFaces result={lastImpsRoll} />
        </div>
      ) : null}
    </section>
  );
}
