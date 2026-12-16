import { Button } from 'react-aria-components';
import { useTranslation } from 'react-i18next';
import { useGrimoire } from '../../../lib/grimoire';
import { Icon } from '../../atoms/Icon/Icon';
import { InkButton } from '../../atoms/InkButton/InkButton';
import type { GrimoireTriggerProps } from './GrimoireTrigger.models';
import './GrimoireTrigger.styles.css';

/** Desktop button or phone 48px header icon button that toggles the Grimoire. */
export function GrimoireTrigger({
  variant,
  isOpen,
  pinned,
  controlsId,
  onPress,
}: GrimoireTriggerProps) {
  const { t } = useTranslation('grimoire');
  const grimoire = useGrimoire();
  const expanded = isOpen ?? (variant === 'phone' ? grimoire.sheetOpen : grimoire.open);
  const isPinned = pinned ?? grimoire.pinned;
  const targetId = controlsId ?? grimoire.panelId;
  const handlePress = onPress ?? (() => grimoire.toggle('trigger'));

  if (variant === 'phone') {
    return (
      <Button
        type="button"
        className="wo-grim-trigger__phone"
        aria-label={t('title')}
        aria-expanded={expanded}
        aria-controls={targetId}
        aria-keyshortcuts="?"
        onPress={handlePress}
      >
        <Icon name="book-open" size="lg" />
        {isPinned ? <span className="wo-grim-trigger__pin-dot" aria-hidden="true" /> : null}
      </Button>
    );
  }

  return (
    <InkButton
      variant="secondary"
      seedKey="grimoire-trigger"
      className="wo-grim-trigger__desktop"
      ariaExpanded={expanded}
      ariaControls={targetId}
      ariaKeyshortcuts="?"
      onPress={handlePress}
    >
      <Icon name="book-open" size="md" />
      <span>{t('title')}</span>
      <kbd className="wo-grim-trigger__kbd" aria-hidden="true">
        ?
      </kbd>
    </InkButton>
  );
}
