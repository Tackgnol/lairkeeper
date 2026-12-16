import { clsx } from 'clsx';
import { useMemo, useRef } from 'react';
import { Button } from 'react-aria-components';
import { useMeasuredFrameSize } from '../../../hooks/useMeasuredFrameSize';
import { useInkSeed } from '../../../lib/ink/ink';
import type { InkButtonProps } from './InkButton.models';
import { buildButtonFrame, defaultButtonFrameSize } from './InkButton.utils';
import './InkButton.styles.css';

/** Hand-drawn ink-styled button built on React Aria Button. */
export function InkButton({
  children,
  variant = 'secondary',
  type = 'button',
  name,
  value,
  isDisabled = false,
  seedKey,
  className,
  onPress,
  ariaLabel,
  ariaExpanded,
  ariaControls,
  ariaKeyshortcuts,
  fullWidth = false,
  square = false,
}: InkButtonProps) {
  const seed = useInkSeed(seedKey);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const defaultSize = defaultButtonFrameSize(fullWidth, square);
  const measuredSize = useMeasuredFrameSize(buttonRef, fullWidth && variant !== 'ghost');

  const frameSize = fullWidth && measuredSize ? measuredSize : defaultSize;
  const paths = useMemo(
    () => buildButtonFrame(seed, variant, frameSize.width, frameSize.height),
    [seed, variant, frameSize.width, frameSize.height]
  );

  return (
    <Button
      ref={buttonRef}
      type={type}
      name={name}
      value={value}
      isDisabled={isDisabled}
      onPress={onPress}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      aria-keyshortcuts={ariaKeyshortcuts}
      className={clsx(
        'wo-btn',
        'wo-btn--drawn',
        `wo-btn--${variant}`,
        fullWidth && 'wo-btn--full',
        square && 'wo-btn--square',
        className
      )}
    >
      {paths.length > 0 ? (
        <svg
          viewBox={`0 0 ${frameSize.width} ${frameSize.height}`}
          preserveAspectRatio="none"
          className="wo-ink-layer wo-ink-stretch"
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
      ) : null}
      <span className="wo-btn__content">{children}</span>
    </Button>
  );
}
