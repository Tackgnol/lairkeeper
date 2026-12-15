import { clsx } from 'clsx';
import { Button } from 'react-aria-components';
import { InkHeart } from '../../atoms/InkHeart/InkHeart';
import type { DarkHeartTrackProps } from './DarkHeartTrack.models';
import './DarkHeartTrack.styles.css';

/** Character dark-heart track with optional interactive toggle buttons. */
export function DarkHeartTrack({
  label,
  maxHearts,
  filledHearts,
  heartSize = 'md',
  interactive = false,
  onToggleHeart,
  className,
}: DarkHeartTrackProps) {
  const slots = Array.from({ length: maxHearts }, (_, i) => i);

  return (
    <span
      role="group"
      aria-label={`${label}, ${filledHearts} of ${maxHearts}`}
      className={clsx('wo-dark-hearts', className)}
    >
      {slots.map((index) => {
        const isFull = index < filledHearts;
        if (interactive && onToggleHeart) {
          return (
            <Button
              key={index}
              type="button"
              onPress={() => onToggleHeart(index)}
              aria-label={`Toggle dark heart ${index + 1}`}
              aria-pressed={isFull}
              className="wo-dark-hearts__btn"
            >
              <InkHeart size={heartSize} filled={isFull} />
            </Button>
          );
        }

        return <InkHeart key={index} size={heartSize} filled={isFull} />;
      })}
    </span>
  );
}
