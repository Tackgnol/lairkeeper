import { useTranslation } from 'react-i18next';
import { useIsNarrow } from '../../../hooks/useIsNarrow';
import { useGrimoire } from '../../../lib/grimoire';
import { Icon } from '../../atoms/Icon/Icon';
import { InkButton } from '../../atoms/InkButton/InkButton';
import type { GrimoireTriggerProps } from './GrimoireTrigger.models';
import './GrimoireTrigger.styles.css';

/** Labelled toolbar button or 48px masthead icon button that toggles the Grimoire. */
export function GrimoireTrigger({
  variant,
  isOpen,
  pinned,
  controlsId,
  onPress,
}: GrimoireTriggerProps) {
  const { t } = useTranslation('grimoire');
  const grimoire = useGrimoire();
  const narrow = useIsNarrow();
  // Narrow viewports show the modal sheet, which a pinned-on-load panel never opens.
  const expanded = isOpen ?? (narrow ? grimoire.sheetOpen : grimoire.open);
  const isPinned = pinned ?? grimoire.pinned;
  const targetId = controlsId ?? grimoire.panelId;
  const handlePress = onPress ?? (() => grimoire.toggle('trigger'));

  if (variant === 'icon') {
    return (
      <InkButton
        variant="ghost"
        size="lg"
        square
        className="wo-grim-trigger__icon"
        ariaLabel={t('title')}
        ariaExpanded={expanded}
        ariaControls={targetId}
        ariaKeyshortcuts="?"
        onPress={handlePress}
      >
        <Icon name="book-open" size="lg" />
        {isPinned ? <span className="wo-grim-trigger__pin-dot" aria-hidden="true" /> : null}
      </InkButton>
    );
  }

  return (
    <InkButton
      variant="secondary"
      seedKey="grimoire-trigger"
      className="wo-grim-trigger__labelled"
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
