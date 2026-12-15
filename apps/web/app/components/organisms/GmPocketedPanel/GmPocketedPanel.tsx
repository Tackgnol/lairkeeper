import { clsx } from 'clsx';
import { Button } from 'react-aria-components';
import { useTranslation } from 'react-i18next';
import { FALLOUT_KIND, FALLOUT_SEVERITY } from '../../../lib/fallout';
import type { GmPocketedPanelProps } from './GmPocketedPanel.models';
import './GmPocketedPanel.styles.css';

const POCKET_GROUPS = [
  { kind: FALLOUT_KIND.Calamity, severity: FALLOUT_SEVERITY.Minor, labelKey: 'cycle.minorCalamity' },
  { kind: FALLOUT_KIND.Calamity, severity: FALLOUT_SEVERITY.Major, labelKey: 'cycle.majorCalamity' },
  { kind: FALLOUT_KIND.Blowback, severity: FALLOUT_SEVERITY.Minor, labelKey: 'cycle.minorBlowback' },
  { kind: FALLOUT_KIND.Blowback, severity: FALLOUT_SEVERITY.Major, labelKey: 'cycle.majorBlowback' },
] as const;

/** Interactive 4-row matrix of pocketed minor/major Calamity and Blowback slots on the GM screen. */
export function GmPocketedPanel({ pocketed, onToggleSlot }: GmPocketedPanelProps) {
  const { t } = useTranslation();

  return (
    <section>
      <h2>{t('gm.pocketed')}</h2>
      <div className="wo-gm-pocket__grid">
        {POCKET_GROUPS.map((group) => {
          const label = t(group.labelKey);
          const slots = pocketed.filter(
            (p) => p.kind === group.kind && p.severity === group.severity
          );
          return (
            <div key={`${group.kind}-${group.severity}`} className="wo-gm-pocket__row">
              <span>{label}</span>
              <div className="wo-gm-pocket__boxes">
                {slots.map((slot) => (
                  <Button
                    key={slot.id}
                    type="button"
                    aria-label={t('gm.pocketSlotAria', { label, slot: slot.slotIndex + 1 })}
                    aria-pressed={slot.held}
                    onPress={() => onToggleSlot(slot.id, !slot.held)}
                    className={clsx(
                      'wo-gm-pocket__box',
                      slot.held && 'wo-gm-pocket__box--held'
                    )}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
