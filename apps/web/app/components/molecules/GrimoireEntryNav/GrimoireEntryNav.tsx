import { Button } from 'react-aria-components';
import { useTranslation } from 'react-i18next';
import type { GrimoireEntryNavProps } from './GrimoireEntryNav.models';
import './GrimoireEntryNav.styles.css';

/** Back and "Back to now" navigation controls shown when viewing a pinned Grimoire entry. */
export function GrimoireEntryNav({
  visible,
  canGoBack,
  onBack,
  onBackToNow,
}: GrimoireEntryNavProps) {
  const { t } = useTranslation('grimoire');
  if (!visible) {
    return null;
  }

  return (
    <div className="wo-grim-entry-nav">
      {canGoBack && onBack ? (
        <Button type="button" className="wo-grim-entry-nav__btn" onPress={onBack}>
          ← {t('back')}
        </Button>
      ) : null}
      {onBackToNow ? (
        <Button type="button" className="wo-grim-entry-nav__btn" onPress={onBackToNow}>
          {t('backToNow')}
        </Button>
      ) : null}
    </div>
  );
}
