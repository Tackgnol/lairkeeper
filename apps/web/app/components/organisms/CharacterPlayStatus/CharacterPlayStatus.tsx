import { useTranslation } from 'react-i18next';
import { InkButton } from '@atoms/InkButton/InkButton';
import type { CharacterPlayStatusProps } from './CharacterPlayStatus.models';
import './CharacterPlayStatus.styles.css';

/** Take a dead or retired character out of play after a confirmation, or let the GM return one. */
export function CharacterPlayStatus({
  name,
  canLeavePlay,
  canReturnToPlay,
  onLeavePlay,
  onReturnToPlay,
}: CharacterPlayStatusProps) {
  const { t } = useTranslation();

  if (canReturnToPlay) {
    return (
      <div className="wo-play-status">
        <InkButton variant="secondary" onPress={onReturnToPlay}>
          {t('character.returnToPlay')}
        </InkButton>
      </div>
    );
  }
  if (!canLeavePlay) {
    return null;
  }
  return (
    <details className="wo-play-status">
      <summary>{t('character.leavePlay')}</summary>
      <p>{t('character.leavePlayHint', { name })}</p>
      <InkButton variant="secondary" onPress={onLeavePlay}>
        {t('character.leavePlayConfirm', { name })}
      </InkButton>
    </details>
  );
}
