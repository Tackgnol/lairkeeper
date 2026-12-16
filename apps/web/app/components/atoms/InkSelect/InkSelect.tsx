import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { clsx } from 'clsx';
import { useMemo, useRef, useState } from 'react';
import { Button, ListBox, ListBoxItem, Popover, Select, SelectValue } from 'react-aria-components';
import { useMeasuredFrameSize } from '../../../hooks/useMeasuredFrameSize';
import { useInkSeed } from '../../../lib/ink/ink';
import { ICON_SIZE } from '../../../lib/sizes';
import type { InkSelectProps } from './InkSelect.models';
import { buildSelectPopoverFrame, buildSelectRule } from './InkSelect.utils';
import './InkSelect.styles.css';

/** Hand-drawn write-in line select built on React Aria Select with keyboard navigation and drawn popover frame. */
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
  const popoverSeed = useInkSeed(name ? `select-popover:${name}` : undefined);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const popoverSize = useMeasuredFrameSize(popoverRef, isOpen);

  const paths = useMemo(() => buildSelectRule(seed), [seed]);
  const popoverPaths = useMemo(
    () =>
      popoverSize
        ? buildSelectPopoverFrame(popoverSeed, popoverSize.width, popoverSize.height)
        : [],
    [popoverSeed, popoverSize]
  );

  return (
    <Select
      name={name}
      selectedKey={value}
      defaultSelectedKey={defaultValue}
      onOpenChange={setIsOpen}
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
      <Popover
        ref={popoverRef}
        className={clsx('wo-select__popover', popoverSize && 'wo-select__popover--drawn')}
      >
        {popoverSize && popoverPaths.length > 0 ? (
          <svg
            viewBox={`0 0 ${popoverSize.width} ${popoverSize.height}`}
            width="100%"
            height="100%"
            className="wo-ink-layer"
            aria-hidden="true"
          >
            {popoverPaths.map((p, i) => (
              <path
                key={i}
                d={p.d}
                strokeWidth={p.strokeWidth}
                strokeDasharray={p.strokeDasharray}
                className={`wo-ink-stroke-${p.stroke} wo-ink-fill-${p.fill}`}
              />
            ))}
          </svg>
        ) : null}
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
