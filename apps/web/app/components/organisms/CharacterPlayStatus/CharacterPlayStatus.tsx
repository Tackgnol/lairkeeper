import { useTranslation } from 'react-i18next';
import { InkButton } from '@atoms/InkButton/InkButton';
import { InkDisclosure } from '@atoms/InkDisclosure/InkDisclosure';
import type { CharacterPlayStatusProps } from './CharacterPlayStatus.models';
import './CharacterPlayStatus.styles.css';

/** Take a dead or retired character out of play after a confirmation, or let the GM return one. */
export function CharacterPlayStatus({ name, intent, onSubmit }: CharacterPlayStatusProps) {
  const { t } = useTranslation();

  return (
    <div className="wo-play-status">
      {intent === 'return-to-play' ? (
        <InkButton variant="secondary" onPress={onSubmit}>
          {t('character.returnToPlay')}
        </InkButton>
      ) : (
        <InkDisclosure label={t('character.leavePlay')}>
          <p>{t('character.leavePlayHint', { name })}</p>
          <InkButton variant="secondary" onPress={onSubmit}>
            {t('character.leavePlayConfirm', { name })}
          </InkButton>
        </InkDisclosure>
      )}
    </div>
  );
}
