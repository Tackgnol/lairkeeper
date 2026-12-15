import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { Portrait } from '../../atoms/Portrait/Portrait';
import type { CharPhoneHeaderProps } from './CharPhoneHeader.models';
import { buildGoldSlots } from './CharPhoneHeader.utils';
import './CharPhoneHeader.styles.css';

/** Charcoal phone header displaying the Wicked One's portrait, identity, and gold coin dots. */
export function CharPhoneHeader({
  name,
  race,
  callingKey,
  impulse,
  portraitFile,
  gold,
  goldCap,
}: CharPhoneHeaderProps) {
  const { t } = useTranslation();
  const goldSlots = buildGoldSlots(goldCap);

  return (
    <div className="wo-charphone-head">
      <div className="wo-charphone-head__identity">
        <Portrait file={portraitFile} alt={name} size="sm" />
        <div>
          <h1 className="wo-charphone-head__name">{name}</h1>
          <div className="wo-charphone-head__sub">
            {race} {callingKey} · {impulse}
          </div>
        </div>
      </div>
      <div
        className="wo-charphone-head__gold"
        aria-label={t('character.goldAria', { gold, cap: goldCap })}
      >
        <div className="wo-charphone-head__gold-dots">
          {goldSlots.map((slot) => (
            <span
              key={slot}
              className={clsx(
                'wo-charphone-head__coin',
                slot < gold && 'wo-charphone-head__coin--filled'
              )}
            />
          ))}
        </div>
        <span className="wo-charphone-head__sub">{t('character.gold')}</span>
      </div>
    </div>
  );
}
