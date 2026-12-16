import { clsx } from 'clsx';
import { useRef } from 'react';
import { Button } from 'react-aria-components';
import { useMeasuredFrameSize } from '../../../hooks/useMeasuredFrameSize';
import { useInkSeed } from '../../../lib/ink/ink';
import type { InkButtonProps } from './InkButton.models';
import { buildButtonFrame, defaultButtonFrameSize } from './InkButton.utils';
import './InkButton.styles.css';

/** Hand-drawn ink-styled button atom built on React Aria Button. */
export function InkButton({
  children,
  variant = 'secondary',
  size = 'sm',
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
  circle = false,
}: InkButtonProps) {
  const seed = useInkSeed(seedKey);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const needsFrame = variant !== 'ghost' && variant !== 'link';
  const defaultSize = defaultButtonFrameSize(fullWidth, square);
  const measuredSize = useMeasuredFrameSize(buttonRef, fullWidth && needsFrame);

  const frameSize = fullWidth && measuredSize ? measuredSize : defaultSize;
  const paths = buildButtonFrame(seed, variant, frameSize.width, frameSize.height);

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
        needsFrame && 'wo-btn--drawn',
        `wo-btn--${variant}`,
        size !== 'sm' && `wo-btn--${size}`,
        fullWidth && 'wo-btn--full',
        square && 'wo-btn--square',
        circle && 'wo-btn--circle',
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
