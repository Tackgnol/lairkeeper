import { clsx } from 'clsx';
import { Button } from 'react-aria-components';
import { artUrl, artWebpUrl } from '../../../lib/art-url';
import { Portrait } from '../../atoms/Portrait/Portrait';
import type { QuietValleyMapProps } from './QuietValleyMap.models';
import './QuietValleyMap.styles.css';

/** Interactive Quiet Valley sandbox map with aligned faction tier pins and optional vote avatars. */
export function QuietValleyMap({
  lairName,
  factions,
  selectedFactionId,
  onSelectFaction,
  compact = false,
}: QuietValleyMapProps) {
  return (
    <div className="wo-qvmap">
      <picture>
        <source srcSet={artWebpUrl('map-quiet-valley.jpg')} type="image/webp" />
        <img
          src={artUrl('map-quiet-valley.jpg')}
          alt="The Quiet Valley map"
          loading="lazy"
          className="wo-qvmap__img"
        />
      </picture>

      <span className="wo-qvmap__lair">{lairName}</span>

      {factions.map((faction) => {
        const selected = faction.id === selectedFactionId;
        return (
          <Button
            key={faction.id}
            type="button"
            onPress={() => onSelectFaction?.(faction.id)}
            aria-label={compact ? `${faction.tier} ${faction.name}` : undefined}
            aria-pressed={selected}
            className={clsx('wo-qvmap__pin-btn', selected && 'wo-qvmap__pin-btn--selected')}
            style={{ left: `${faction.mapX}%`, top: `${faction.mapY}%` }}
          >
            <span className={`wo-qvmap__circle wo-qvmap__circle--${faction.alignment}`}>
              {faction.tier}
            </span>
            {!compact ? (
              <>
                {' '}
                <span className="wo-qvmap__tag">{faction.shortName}</span>
              </>
            ) : null}
            {faction.voterPortraits && faction.voterPortraits.length > 0 ? (
              <span className="wo-qvmap__voters" aria-hidden="true">
                {faction.voterPortraits.map((file, idx) => (
                  <span key={`${file}-${idx}`} className="wo-qvmap__voter-dot">
                    <Portrait file={file} alt="" size="2xs" />
                  </span>
                ))}
              </span>
            ) : null}
          </Button>
        );
      })}
    </div>
  );
}
