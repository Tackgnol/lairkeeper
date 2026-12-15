import { DUNGEON_FEATURE_KINDS, featureTokenFor } from '@wo/contracts';
import { useTranslation } from 'react-i18next';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { Token } from '../../atoms/Token/Token';
import type { DefensePickerProps } from './DefensePicker.models';
import './DefensePicker.styles.css';

/** Responsive grid of dashed buttons for choosing a lock, trap, trick, or creature defense. */
export function DefensePicker({ selectedKind, onSelect }: DefensePickerProps) {
  const { t } = useTranslation();

  return (
    <div className="wo-defense-picker">
      {DUNGEON_FEATURE_KINDS.map((kind) => (
        <InkButton
          key={kind}
          variant={selectedKind === kind ? 'primary' : 'dashed'}
          onPress={() => onSelect(kind)}
        >
          <Token file={featureTokenFor(kind)} alt="" size="sm" />
          <span>{t(`dungeon.kinds.${kind}`)}</span>
        </InkButton>
      ))}
    </div>
  );
}
