import { useTranslation } from 'react-i18next';
import { PipTrack } from '../../molecules/PipTrack/PipTrack';
import { RuledList } from '../../molecules/RuledList/RuledList';
import { RuledRow } from '../../molecules/RuledRow/RuledRow';
import type { CharPhoneDetailsProps } from './CharPhoneDetails.models';
import './CharPhoneDetails.styles.css';

/** Abilities list and Wicked/Reckless XP tracks shown below actions on the mobile sheet. */
export function CharPhoneDetails({ abilities, wickedXp, recklessXp }: CharPhoneDetailsProps) {
  const { t } = useTranslation();

  return (
    <>
      <section>
        <h2 className="wo-charphone-details__heading">{t('character.abilities')}</h2>
        <RuledList>
          {abilities.map((ab) => (
            <RuledRow key={ab.id}>
              <div>
                <strong>
                  {ab.core ? '◆ ' : '● '}
                  {ab.name}
                </strong>
                <div>{ab.effect}</div>
              </div>
            </RuledRow>
          ))}
        </RuledList>
      </section>

      <section>
        <h2 className="wo-charphone-details__heading">{t('character.projectAndXp')}</h2>
        <div className="wo-charphone-details__xp">
          <div>
            <strong>{t('character.wickedXp')}</strong>{' '}
            <PipTrack label={t('character.wickedXp')} max={8} value={wickedXp} size="sm" />
          </div>
          <div>
            <strong>{t('character.recklessXp')}</strong>{' '}
            <PipTrack
              label={t('character.recklessXp')}
              max={3}
              value={recklessXp}
              accent="blood"
              size="sm"
            />
          </div>
        </div>
      </section>
    </>
  );
}
