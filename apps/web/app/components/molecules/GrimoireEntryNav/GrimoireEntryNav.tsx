import { useTranslation } from 'react-i18next';
import { InkButton } from '../../atoms/InkButton/InkButton';
import type { GrimoireEntryNavProps } from './GrimoireEntryNav.models';
import './GrimoireEntryNav.styles.css';

/** Back and "Back to now" navigation controls shown above a pinned Grimoire entry. */
export function GrimoireEntryNav({ onBack, onBackToNow }: GrimoireEntryNavProps) {
  const { t } = useTranslation('grimoire');

  return (
    <div className="wo-grim-entry-nav">
      {onBack ? (
        <InkButton variant="link" onPress={onBack}>
          ← {t('back')}
        </InkButton>
      ) : null}
      <InkButton variant="link" onPress={onBackToNow}>
        {t('backToNow')}
      </InkButton>
    </div>
  );
}
