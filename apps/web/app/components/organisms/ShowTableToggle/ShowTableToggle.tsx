import { ROLE } from '@wo/contracts';
import { useTranslation } from 'react-i18next';
import { useViewMode } from '../../../lib/view-mode';
import { Icon } from '../../atoms/Icon/Icon';
import { InkButton } from '../../atoms/InkButton/InkButton';
import type { ShowTableToggleProps } from './ShowTableToggle.models';

/** Toggles a GM screen into table-facing mode (hiding rail and GM-only panels). */
export function ShowTableToggle({ className = '' }: ShowTableToggleProps) {
  const { t } = useTranslation();
  const { role, isTablePreview, toggleTablePreview } = useViewMode();

  if (role !== ROLE.Gm) {
    return null;
  }

  return (
    <InkButton variant="secondary" onPress={toggleTablePreview} className={className}>
      <Icon name={isTablePreview ? 'eye-slash' : 'tv'} size="md" />
      <span>{isTablePreview ? t('actions.backToGm') : t('actions.showTable')}</span>
    </InkButton>
  );
}
