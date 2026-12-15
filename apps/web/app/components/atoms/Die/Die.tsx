import { dieFaceFile } from '@wo/contracts';
import { clsx } from 'clsx';
import { artUrl, artWebpUrl } from '../../../lib/art-url';
import { DIE_SIZE, KEPT_DIE_SCALE } from '../../../lib/sizes';
import type { DieProps } from './Die.models';
import './Die.styles.css';

/** CC0 flat die face 1..6; kept dice sit on the blood splatter while others fade. */
export function Die({ value, size = 'md', kept = false, faded = false, className }: DieProps) {
  const clamped = Math.min(6, Math.max(1, Math.round(value)));
  const file = dieFaceFile(clamped);
  const px = DIE_SIZE[size];
  const boxSize = kept ? Math.round(px * KEPT_DIE_SCALE) : px;

  return (
    <span
      className={clsx('wo-die', { 'wo-keep': kept, 'wo-die--faded': faded }, className)}
      style={{ width: boxSize, height: boxSize }}
    >
      <picture>
        <source srcSet={artWebpUrl(file)} type="image/webp" />
        <img
          src={artUrl(file)}
          alt={`Die showing ${clamped}`}
          width={px}
          height={px}
          className="wo-die__img"
        />
      </picture>
    </span>
  );
}
