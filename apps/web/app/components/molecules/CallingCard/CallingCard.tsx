import { RadioButton, RadioField } from 'react-aria-components';
import { Portrait } from '../../atoms/Portrait/Portrait';
import type { CallingCardProps } from './CallingCard.models';
import './CallingCard.styles.css';

/** Selectable calling portrait tile built on React Aria RadioField and RadioButton. */
export function CallingCard({ value, name, portraitFile }: CallingCardProps) {
  return (
    <RadioField value={value} className="wo-calling-card">
      <RadioButton className="wo-calling-card__btn">
        <Portrait file={portraitFile} alt="" size="sm" />
        <span>{name}</span>
      </RadioButton>
    </RadioField>
  );
}
