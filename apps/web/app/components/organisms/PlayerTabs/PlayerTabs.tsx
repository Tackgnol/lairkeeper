import { clsx } from 'clsx';
import { Link } from 'react-router';
import type { PlayerTabsProps } from './PlayerTabs.models';
import './PlayerTabs.styles.css';

/** Bottom tab bar carrying the player navigation on narrow viewports (WO-075). */
export function PlayerTabs({ items, currentPath }: PlayerTabsProps) {
  return (
    <nav className="wo-player-tabs wo-rail-surface" aria-label="Player navigation">
      {items.map((tab) => {
        const active = currentPath.includes(tab.match);
        return (
          <Link
            key={tab.href}
            to={tab.href}
            aria-current={active ? 'page' : undefined}
            className={clsx('wo-player-tabs__tab', {
              'wo-player-tabs__tab--active': active,
              'wo-player-tabs__tab--urgent': tab.urgent,
            })}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
