import { clsx } from 'clsx';
import { useMemo } from 'react';
import { Button } from 'react-aria-components';
import { useInkSeed } from '../../../lib/ink/ink';
import { PIP_SIZE } from '../../../lib/sizes';
import type { InkPipProps } from './InkPip.models';
import { buildInkPip } from './InkPip.utils';
import './InkPip.styles.css';

/** Hand-drawn square ink pip atom, interactive via React Aria Button when onPress is provided. */
export function InkPip({
  filled,
  accent = 'ink',
  size = 'md',
  onPress,
  ariaLabel,
  seedKey,
  className,
}: InkPipProps) {
  const seed = useInkSeed(seedKey);
  const paths = useMemo(() => buildInkPip(seed, filled, accent), [seed, filled, accent]);
  const px = PIP_SIZE[size];

  if (onPress) {
    return (
      <Button
        type="button"
        onPress={onPress}
        aria-label={ariaLabel}
        aria-pressed={filled}
        className={clsx('wo-pip', 'wo-pip--interactive', className)}
      >
        <span className="wo-pip__box" style={{ width: px, height: px }} aria-hidden="true">
          <svg viewBox="0 0 18 18" className="wo-ink-layer" aria-hidden="true">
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
      </Button>
    );
  }

  return (
    <span className={clsx('wo-pip', className)} aria-hidden="true">
      <span className="wo-pip__box" style={{ width: px, height: px }}>
        <svg viewBox="0 0 18 18" className="wo-ink-layer" aria-hidden="true">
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
    </span>
  );
}
