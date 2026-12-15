import { clsx } from 'clsx';
import { Button } from 'react-aria-components';
import { useTranslation } from 'react-i18next';
import { ATTRIBUTE_GROUPS } from '../../../lib/attributes';
import { PipTrack } from '../../molecules/PipTrack/PipTrack';
import type { CharacterActionsListProps } from './CharacterActionsList.models';
import './CharacterActionsList.styles.css';

/** Attribute groups and selectable action-rating rows for the character sheet. */
export function CharacterActionsList({
  actionRatings,
  selectedActionKey,
  onSelectAction,
}: CharacterActionsListProps) {
  const { t } = useTranslation();

  return (
    <>
      <h2>{t('character.actions')}</h2>
      {ATTRIBUTE_GROUPS.map((group) => (
        <div key={group.key} className="wo-char-actions__group">
          <h3>{group.label}</h3>
          {group.actions.map((actKey) => {
            const rating = actionRatings[actKey] ?? 0;
            const active = selectedActionKey === actKey;
            return (
              <Button
                key={actKey}
                type="button"
                onPress={() => onSelectAction({ actionKey: actKey, attributeKey: group.key })}
                className={clsx('wo-char-actions__btn', active && 'wo-char-actions__btn--active')}
              >
                <strong className="wo-char-actions__label">{actKey}</strong>
                <PipTrack label={actKey} max={3} value={rating} size="sm" />
              </Button>
            );
          })}
        </div>
      ))}
    </>
  );
}
