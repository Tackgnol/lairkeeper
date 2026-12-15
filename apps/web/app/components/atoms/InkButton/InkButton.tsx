import { clsx } from 'clsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from 'react-aria-components';
import { useInkSeed } from '../../../lib/ink/ink';
import type { ButtonFrameSize, InkButtonProps } from './InkButton.models';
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
  fullWidth = false,
  square = false,
}: InkButtonProps) {
  const seed = useInkSeed(seedKey);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const defaultSize = defaultButtonFrameSize(fullWidth, square);
  const [measuredSize, setMeasuredSize] = useState<ButtonFrameSize | null>(null);

  useEffect(() => {
    if (!fullWidth || variant === 'ghost' || typeof ResizeObserver === 'undefined') {
      return;
    }
    const element = buttonRef.current;
    if (!element) {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      const borderBox = entry?.borderBoxSize?.[0];
      const nextWidth = Math.round(borderBox?.inlineSize || element.offsetWidth);
      const nextHeight = Math.round(borderBox?.blockSize || element.offsetHeight);
      if (nextWidth <= 0 || nextHeight <= 0) {
        return;
      }
      setMeasuredSize((prev) =>
        prev && prev.width === nextWidth && prev.height === nextHeight
          ? prev
          : { width: nextWidth, height: nextHeight }
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [fullWidth, variant]);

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
