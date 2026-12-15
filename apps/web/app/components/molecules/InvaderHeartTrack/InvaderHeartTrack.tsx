import { clsx } from 'clsx';
import { InkHeart } from '../../atoms/InkHeart/InkHeart';
import type { InvaderHeartTrackProps } from './InvaderHeartTrack.models';
import { heartSlashesAt } from './InvaderHeartTrack.utils';
import './InvaderHeartTrack.styles.css';

/** Read-only slashed heart track showing accumulated damage on an invading adventurer. */
export function InvaderHeartTrack({
  label,
  maxHearts,
  slashes,
  heartSize = 'md',
  className,
}: InvaderHeartTrackProps) {
  const slots = Array.from({ length: maxHearts }, (_, i) => i);
  const totalSlashes = maxHearts * 2;

  return (
    <span
      role="img"
      aria-label={`${label}, ${slashes} of ${totalSlashes} slashes`}
      className={clsx('wo-invader-hearts', className)}
    >
      {slots.map((index) => (
        <InkHeart key={index} size={heartSize} slashes={heartSlashesAt(slashes, index)} />
      ))}
    </span>
  );
}
