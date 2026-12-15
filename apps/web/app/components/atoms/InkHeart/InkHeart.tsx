import { clsx } from 'clsx';
import { HEART_SIZE } from '../../../lib/sizes';
import type { InkHeartProps } from './InkHeart.models';
import './InkHeart.styles.css';

const HEART_PATH =
  'M12 20.5s-7.5-4.6-7.5-10.4A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 2.5c0 5.8-7.5 10.4-7.5 10.4z';

/** Single inked SVG heart supporting dark-heart fill and 0..2 invader slashes. */
export function InkHeart({ size = 'md', filled = false, slashes = 0, className }: InkHeartProps) {
  const px = HEART_SIZE[size];
  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 24 24"
      className={clsx('wo-heart', className)}
      aria-hidden="true"
    >
      <path
        d={HEART_PATH}
        className={clsx('wo-heart__path', {
          'wo-heart__path--full': filled,
          'wo-heart__path--slashed': slashes >= 2,
        })}
      />
      {slashes >= 1 ? <line x1="6" y1="17" x2="15" y2="5" className="wo-heart__slash" /> : null}
      {slashes >= 2 ? <line x1="10" y1="19" x2="19" y2="7" className="wo-heart__slash" /> : null}
    </svg>
  );
}
