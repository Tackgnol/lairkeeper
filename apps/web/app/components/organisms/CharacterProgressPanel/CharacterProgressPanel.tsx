import { useTranslation } from 'react-i18next';
import { InkClock } from '../../atoms/InkClock/InkClock';
import { Token } from '../../atoms/Token/Token';
import { PipTrack } from '../../molecules/PipTrack/PipTrack';
import { RuledList } from '../../molecules/RuledList/RuledList';
import { RuledRow } from '../../molecules/RuledRow/RuledRow';
import type { CharacterProgressPanelProps } from './CharacterProgressPanel.models';
import { formatCallingNotes } from './CharacterProgressPanel.utils';
import './CharacterProgressPanel.styles.css';

/** Project clocks, Wicked/Reckless XP tracks, minion packs, and calling notes for a character sheet. */
export function CharacterProgressPanel({
  clocks,
  wickedXp,
  recklessXp,
  minionPacks,
  callingState,
  canEdit,
  onMarkXp,
}: CharacterProgressPanelProps) {
  const { t } = useTranslation();

  return (
    <>
      <div>
        <h2>{t('character.projectAndXp')}</h2>
        {clocks.map((clock) => (
          <div key={clock.id} className="wo-char-progress__clock">
            <InkClock name={clock.name} size={clock.size} filled={clock.filled} diameter="md" />
            <div>
              <strong>{clock.name}</strong>
              <div className="wo-subtitle">
                {clock.subtitle} ·{' '}
                {t('character.clockProgress', { filled: clock.filled, size: clock.size })}
              </div>
            </div>
          </div>
        ))}
        <div className="wo-char-progress__xp">
          <div>
            <strong>{t('character.wickedXp')}</strong>{' '}
            <PipTrack
              label={t('character.wickedXp')}
              max={8}
              value={wickedXp}
              size="sm"
              interactive={canEdit}
              onSelect={(val) => onMarkXp('wicked', val)}
            />
          </div>
          <div>
            <strong>{t('character.recklessXp')}</strong>{' '}
            <PipTrack
              label={t('character.recklessXp')}
              max={3}
              value={recklessXp}
              accent="blood"
              size="sm"
              interactive={canEdit}
              onSelect={(val) => onMarkXp('reckless', val)}
            />
          </div>
        </div>
      </div>

      {minionPacks.length > 0 ? (
        <div>
          <h2>{t('character.minionPack')}</h2>
          <RuledList>
            {minionPacks.map((pack) => (
              <RuledRow key={pack.id}>
                <div className="wo-char-progress__pack">
                  <Token file={pack.tokenFile} alt={pack.name} size="md" />
                  <div>
                    <strong>{pack.name}</strong>
                    <div className="wo-subtitle">{pack.summary}</div>
                  </div>
                </div>
              </RuledRow>
            ))}
          </RuledList>
        </div>
      ) : null}

      <div>
        <h3>{t('character.callingSubsystem')}</h3>
        <p className="wo-subtitle">
          {formatCallingNotes(callingState, t('character.standardCalling'))}
        </p>
      </div>
    </>
  );
}
