import { Icon } from '../../atoms/Icon/Icon';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { WriteInLine } from '../../atoms/WriteInLine/WriteInLine';
import type { SearchBoxProps } from './SearchBox.models';
import './SearchBox.styles.css';

/** Reusable write-in search input with clear button for filtering lists across the app. */
export function SearchBox({
  name,
  value,
  label,
  placeholder,
  clearLabel,
  seedKey,
  onChange,
}: SearchBoxProps) {
  const hasValue = value.trim().length > 0;

  return (
    <div className="wo-search-box">
      <WriteInLine
        type="search"
        name={name}
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        seedKey={seedKey}
        className="wo-search-box__input"
      />
      {hasValue ? (
        <InkButton
          variant="ghost"
          size="md"
          square
          ariaLabel={clearLabel}
          onPress={() => onChange('')}
        >
          <Icon name="x-mark" size="md" />
        </InkButton>
      ) : null}
    </div>
  );
}
