import { FALLOUT_SEVERITIES, FALLOUT_SEVERITY } from '@wo/contracts';
import { clsx } from 'clsx';
import { Button } from 'react-aria-components';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { RANDOM_TABLE_SLOTS } from '~/lib/fallout';
import { InkButton } from '@atoms/InkButton/InkButton';
import { RuledList } from '@molecules/RuledList/RuledList';
import { RuledRow } from '@molecules/RuledRow/RuledRow';
import type { FalloutOutcomePanelProps } from './FalloutOutcomePanel.models';
import './FalloutOutcomePanel.styles.css';

/** GM outcome selector, pocket/play-out actions, and d6 random table for Calamity & Blowback. */
export function FalloutOutcomePanel({
  campaignId,
  kind,
  severity,
  pocketed,
  randomEntry,
  minorPocketed,
  majorPocketed,
  onSelectSeverity,
  onPocket,
  onRollRandomTable,
}: FalloutOutcomePanelProps) {
  const { t } = useTranslation();
  const canPocket = severity !== null && severity !== FALLOUT_SEVERITY.None;

  return (
    <>
      <section>
        <h3>{t('fallout.whatCame')}</h3>
        <RuledList>
          {FALLOUT_SEVERITIES.map((sev) => (
            <Button
              key={sev}
              type="button"
              aria-pressed={severity === sev}
              onPress={() => onSelectSeverity(sev)}
              className={clsx(
                'wo-fallout-outcome__btn',
                severity === sev && 'wo-fallout-outcome__btn--selected'
              )}
            >
              {t(`fallout.${sev}`)}
            </Button>
          ))}
        </RuledList>
        <div className="wo-fallout-outcome__actions">
          <InkButton variant="secondary" onPress={onPocket} isDisabled={pocketed || !canPocket}>
            {t(pocketed ? 'fallout.pocketed' : 'fallout.pocketIt')}
          </InkButton>
          <Link to={`/c/${campaignId}/invasion`} className="wo-btn wo-btn--primary">
            {t('fallout.playOutNow')}
          </Link>
        </div>
        <p className="wo-subtitle">
          {t('fallout.pocketedSummary', { minor: minorPocketed, major: majorPocketed })}
        </p>
      </section>

      <section>
        <div className="wo-fallout-outcome__table-head">
          <h3>{t('fallout.randomTable')}</h3>
          <InkButton variant="secondary" onPress={onRollRandomTable}>
            {t('fallout.rollD6')}
          </InkButton>
        </div>
        <RuledList>
          {RANDOM_TABLE_SLOTS.map((slot) => (
            <RuledRow key={slot} highlighted={randomEntry === slot}>
              <strong>{slot}.</strong>
              <span className="wo-fallout-outcome__entry">
                {t(`fallout.tables.${kind}.${slot}`)}
              </span>
            </RuledRow>
          ))}
        </RuledList>
      </section>
    </>
  );
}
