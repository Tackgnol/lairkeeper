import { isAdventurerTakenOut } from '@wo/rules';
import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { Portrait } from '../../atoms/Portrait/Portrait';
import { InvaderHeartTrack } from '../../molecules/InvaderHeartTrack/InvaderHeartTrack';
import type { InvasionPartyListProps } from './InvasionPartyList.models';
import './InvasionPartyList.styles.css';

/** Invading adventurer party sidebar showing hearts, slashes, front-line highlight, and GM notes. */
export function InvasionPartyList({
  adventurers,
  frontAdventurerId,
  showGmControls,
  onAddSlash,
}: InvasionPartyListProps) {
  const { t } = useTranslation();

  return (
    <aside className="wo-inv-party">
      <h2>{t('invasion.invadersTitle')}</h2>
      {adventurers.map((adv) => {
        const out = isAdventurerTakenOut(adv.tier, adv.slashes);
        const isFront = frontAdventurerId === adv.id;

        return (
          <div
            key={adv.id}
            className={clsx('wo-inv-party__adv', {
              'wo-inv-party__adv--front': isFront,
              'wo-inv-party__adv--out': out,
            })}
          >
            <Portrait file={adv.figureFile} alt={adv.name} size="md" shadow />
            <div className="wo-inv-party__body">
              <strong>
                {adv.name}
                {out ? `, ${t('invasion.takenOut')}` : ''}
              </strong>
              <div className="wo-subtitle">
                {t('invasion.adventurerMeta', { classKey: adv.classKey, tier: adv.tier })}
              </div>
              <InvaderHeartTrack
                label={adv.name}
                maxHearts={adv.tier + 1}
                slashes={adv.slashes}
                heartSize="xs"
              />
              {showGmControls ? (
                <>
                  {adv.traitsNote ? <div className="wo-subtitle">{adv.traitsNote}</div> : null}
                  {adv.gmNotes ? <div className="wo-subtitle">{adv.gmNotes}</div> : null}
                  {!out ? (
                    <InkButton variant="secondary" onPress={() => onAddSlash(adv.id)}>
                      {t('invasion.addSlash')}
                    </InkButton>
                  ) : null}
                </>
              ) : null}
            </div>
          </div>
        );
      })}
    </aside>
  );
}
