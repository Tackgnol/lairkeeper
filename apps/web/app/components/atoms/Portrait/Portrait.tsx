import { clsx } from 'clsx';
import { artUrl, artWebpUrl } from '../../../lib/art-url';
import { PORTRAIT_SIZE } from '../../../lib/sizes';
import type { PortraitProps } from './Portrait.models';
import './Portrait.styles.css';

/** Cut-out character, adventurer, or imp illustration (never circle-cropped). */
export function Portrait({
  file,
  alt,
  size = 'md',
  shadow = false,
  className,
}: PortraitProps) {
  const { width, height } = PORTRAIT_SIZE[size];
  return (
    <picture>
      <source srcSet={artWebpUrl(file)} type="image/webp" />
      <img
        src={artUrl(file)}
        alt={alt}
        width={width}
        height={height}
        className={clsx('wo-portrait', shadow && 'wo-portrait--shadow', className)}
      />
    </picture>
  );
}
