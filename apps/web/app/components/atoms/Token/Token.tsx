import { clsx } from 'clsx';
import { artUrl, artWebpUrl } from '../../../lib/art-url';
import { TOKEN_SIZE } from '../../../lib/sizes';
import type { TokenProps } from './Token.models';
import './Token.styles.css';

/** Render a CC0 dungeon/race/feature token with WebP primary and PNG fallback. */
export function Token({ file, alt, size = 'md', className }: TokenProps) {
  const px = TOKEN_SIZE[size];
  return (
    <picture className="wo-token-picture">
      <source srcSet={artWebpUrl(file)} type="image/webp" />
      <img
        src={artUrl(file)}
        alt={alt}
        width={px}
        height={px}
        loading="lazy"
        className={clsx('wo-token', className)}
      />
    </picture>
  );
}
