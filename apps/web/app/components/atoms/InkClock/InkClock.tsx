import { clsx } from 'clsx';
import { useMemo } from 'react';
import { Button } from 'react-aria-components';
import { useInkSeed } from '../../../lib/ink/ink';
import { CLOCK_SIZE } from '../../../lib/sizes';
import type { InkClockProps } from './InkClock.models';
import { buildInkClock } from './InkClock.utils';
import './InkClock.styles.css';

/** Hand-drawn Rough.js SVG segmented clock (never a progress bar, never third-party clock art). */
export function InkClock({
  name,
  size,
  filled,
  diameter = 'md',
  interactive = false,
  onTick,
  seedKey,
  className,
}: InkClockProps) {
  const seed = useInkSeed(seedKey ?? `clock:${name}:${size}`);
  const paths = useMemo(() => buildInkClock(size, filled, seed), [size, filled, seed]);
  const label = `${name}, ${filled} of ${size}`;
  const px = CLOCK_SIZE[diameter];

  if (interactive && onTick) {
    return (
      <Button
        type="button"
        onPress={onTick}
        aria-label={label}
        className={clsx('wo-clock', 'wo-clock--interactive', className)}
      >
        <svg
          width={px}
          height={px}
          viewBox="0 0 128 128"
          className="wo-clock__svg"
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
      </Button>
    );
  }

  return (
    <span role="img" aria-label={label} className={clsx('wo-clock', className)}>
      <svg
        width={px}
        height={px}
        viewBox="0 0 128 128"
        className="wo-clock__svg"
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
    </span>
  );
}
