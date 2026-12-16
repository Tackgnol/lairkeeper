import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { useGrimoire } from '../../../lib/grimoire';
import { useInkSeed } from '../../../lib/ink/ink';
import { InkButton } from '../../atoms/InkButton/InkButton';
import type { GrimoireInfoMarkProps } from './GrimoireInfoMark.models';
import { buildInfoMarkRing } from './GrimoireInfoMark.utils';
import './GrimoireInfoMark.styles.css';

/** Hand-drawn blood info ring (26px drawing inside a 44px InkButton circle) opening a specific Grimoire entry. */
export function GrimoireInfoMark({
  entryKey,
  entryTitle,
  onPress,
  className,
}: GrimoireInfoMarkProps) {
  const { t } = useTranslation('grimoire');
  const { show } = useGrimoire();
  const seed = useInkSeed(`info-mark:${entryKey}`);
  const ringPaths = buildInfoMarkRing(seed);

  return (
    <InkButton
      variant="ghost"
      circle
      className={clsx('wo-grim-info', className)}
      ariaLabel={t('infoMarkLabel', { title: entryTitle })}
      onPress={() => {
        if (onPress) {
          onPress();
        } else {
          show(entryKey, 'info');
        }
      }}
    >
      <span className="wo-grim-info__ring" aria-hidden="true">
        <svg viewBox="0 0 26 26" className="wo-ink-layer">
          {ringPaths.map((p, i) => (
            <path
              key={i}
              d={p.d}
              strokeWidth={p.strokeWidth}
              strokeDasharray={p.strokeDasharray}
              className={`wo-ink-stroke-${p.stroke} wo-ink-fill-${p.fill}`}
            />
          ))}
        </svg>
        <span className="wo-grim-info__glyph">i</span>
      </span>
    </InkButton>
  );
}
