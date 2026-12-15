import { clsx } from 'clsx';
import { useMemo } from 'react';
import { CheckboxButton, CheckboxField } from 'react-aria-components';
import { useInkSeed } from '../../../lib/ink/ink';
import type { TickBoxProps } from './TickBox.models';
import { buildTickBoxFrame } from './TickBox.utils';
import './TickBox.styles.css';

/** Hand-drawn inked square checkbox with blood-splatter tick on React Aria CheckboxField. */
export function TickBox({
  label,
  isSelected,
  onChange,
  isDisabled = false,
  strikeWhenSelected = false,
  name,
  value,
  seedKey,
  className,
}: TickBoxProps) {
  const defaultSeedKey = name || value ? `tick:${name ?? ''}:${value ?? ''}` : undefined;
  const seed = useInkSeed(seedKey ?? defaultSeedKey);
  const paths = useMemo(() => buildTickBoxFrame(seed, isSelected), [seed, isSelected]);

  return (
    <CheckboxField
      isSelected={isSelected}
      onChange={onChange}
      isDisabled={isDisabled}
      name={name}
      value={value}
      className={clsx('wo-tickbox', strikeWhenSelected && 'wo-tickbox--strike', className)}
    >
      <CheckboxButton className="wo-tickbox__btn">
        <span
          className={clsx('wo-tickbox__box', isSelected && 'wo-splat')}
          aria-hidden="true"
        >
          <svg viewBox="0 0 22 22" className="wo-ink-layer" aria-hidden="true">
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
        </span>
        <span className="wo-tickbox__label">{label}</span>
      </CheckboxButton>
    </CheckboxField>
  );
}
