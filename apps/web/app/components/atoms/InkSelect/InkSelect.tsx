import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { clsx } from 'clsx';
import { useMemo } from 'react';
import { Button, ListBox, ListBoxItem, Popover, Select, SelectValue } from 'react-aria-components';
import { useInkSeed } from '../../../lib/ink/ink';
import { ICON_SIZE } from '../../../lib/sizes';
import type { InkSelectProps } from './InkSelect.models';
import { buildSelectRule } from './InkSelect.utils';
import './InkSelect.styles.css';

/** Hand-drawn write-in line select built on React Aria Select with keyboard navigation and popover. */
export function InkSelect({
  id,
  name,
  options,
  value,
  defaultValue,
  onValueChange,
  onBlur,
  isDisabled = false,
  placeholder,
  ariaLabel,
  seedKey,
  className,
}: InkSelectProps) {
  const seed = useInkSeed(seedKey ?? name);
  const paths = useMemo(() => buildSelectRule(seed), [seed]);

  return (
    <Select
      name={name}
      selectedKey={value}
      defaultSelectedKey={defaultValue}
      onSelectionChange={(key) => {
        if (key !== null) {
          onValueChange?.(String(key));
        }
      }}
      onBlur={onBlur}
      isDisabled={isDisabled}
      placeholder={placeholder}
      aria-label={ariaLabel}
      aria-labelledby={!ariaLabel && id ? `${id}-label` : undefined}
      className={clsx('wo-select-wrap', className)}
    >
      <Button id={id} className="wo-select">
        <SelectValue className="wo-select__value" />
        <ChevronDownIcon
          width={ICON_SIZE.md}
          height={ICON_SIZE.md}
          className="wo-select__chevron"
          aria-hidden="true"
        />
      </Button>
      <svg
        viewBox="0 0 280 8"
        preserveAspectRatio="none"
        className="wo-select__rule wo-ink-stretch"
        aria-hidden="true"
      >
        {paths.map((p, i) => (
          <path
            key={i}
            d={p.d}
            strokeWidth={p.strokeWidth}
            strokeDasharray={p.strokeDasharray}
            className={`wo-ink-stroke-${p.stroke} wo-ink-fill-${p.fill}`}
          />
        ))}
      </svg>
      <Popover className="wo-select__popover">
        <ListBox className="wo-select__listbox">
          {options.map((opt) => (
            <ListBoxItem
              key={opt.value}
              id={opt.value}
              textValue={opt.label}
              className="wo-select__option"
            >
              {opt.label}
            </ListBoxItem>
          ))}
        </ListBox>
      </Popover>
    </Select>
  );
}
