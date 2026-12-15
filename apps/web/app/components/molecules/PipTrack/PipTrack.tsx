import { clsx } from 'clsx';
import { InkPip } from '../../atoms/InkPip/InkPip';
import type { PipTrackProps } from './PipTrack.models';
import { buildPipSlots, nextPipValue } from './PipTrack.utils';
import './PipTrack.styles.css';

/** Square ink pip track for action ratings, Wicked/Reckless XP, and master plan steps. */
export function PipTrack({
  label,
  max,
  value,
  accent = 'ink',
  size = 'md',
  interactive = false,
  onSelect,
  className,
}: PipTrackProps) {
  const slots = buildPipSlots(max);

  return (
    <span
      role="group"
      aria-label={`${label}, ${value} of ${max}`}
      className={clsx('wo-pips', className)}
    >
      {slots.map((slot) => (
        <InkPip
          key={slot}
          filled={slot <= value}
          accent={accent}
          size={size}
          seedKey={`pip:${label}:${slot}`}
          ariaLabel={`Set ${label} to ${slot}`}
          onPress={interactive && onSelect ? () => onSelect(nextPipValue(value, slot)) : undefined}
        />
      ))}
    </span>
  );
}
