import { clsx } from 'clsx';
import type { BannerPlateProps } from './BannerPlate.models';
import './BannerPlate.styles.css';

/** Faction banner plate keeping the 500:88 aspect ratio and 17.6% centered tier box. */
export function BannerPlate({ alignment, tier, name, className }: BannerPlateProps) {
  return (
    <div className={clsx('wo-banner', `wo-banner--${alignment}`, className)}>
      <span className="wo-banner__tier" aria-label={`Tier ${tier}`}>
        {tier}
      </span>
      <span className="wo-banner__name">{name}</span>
    </div>
  );
}
