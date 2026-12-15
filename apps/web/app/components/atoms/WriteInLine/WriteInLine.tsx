import { clsx } from 'clsx';
import { useMemo } from 'react';
import { Input } from 'react-aria-components';
import { useInkSeed } from '../../../lib/ink/ink';
import type { WriteInLineProps } from './WriteInLine.models';
import { buildWriteInRule } from './WriteInLine.utils';
import './WriteInLine.styles.css';

/** Single-rule hand-drawn write-in text input built on React Aria Input and compatible with React Hook Form refs. */
export function WriteInLine({
  inputRef,
  sizeVariant = 'body',
  seedKey,
  className,
  ...rest
}: WriteInLineProps) {
  const seed = useInkSeed(seedKey ?? rest.name);
  const paths = useMemo(() => buildWriteInRule(seed, sizeVariant), [seed, sizeVariant]);

  return (
    <span className={clsx('wo-write-in-wrap', className)}>
      <Input
        ref={inputRef}
        className={clsx('wo-write-in', sizeVariant !== 'body' && `wo-write-in--${sizeVariant}`)}
        {...rest}
      />
      <svg
        viewBox="0 0 280 8"
        preserveAspectRatio="none"
        className="wo-write-in__rule wo-ink-stretch"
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
