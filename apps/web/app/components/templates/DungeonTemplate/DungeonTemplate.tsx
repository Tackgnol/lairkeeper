import type { DungeonTemplateProps } from './DungeonTemplate.models';
import './DungeonTemplate.styles.css';

/** Shared slot layout for GM and read-only player/table dungeon screens (STD-003). */
export function DungeonTemplate({
  title,
  tierBar,
  headerActions,
  drawer,
  map,
  themeRooms,
  inspector,
}: DungeonTemplateProps) {
  return (
    <>
      <header className="wo-dungeon-tpl__head">
        <div>
          <h1>{title}</h1>
          <div className="wo-dungeon-tpl__tier-bar">{tierBar}</div>
        </div>
        <div className="wo-dungeon-tpl__actions">{headerActions}</div>
      </header>

      {drawer}

      <div className="wo-dungeon-tpl__cols">
        <div className="wo-dungeon-tpl__map-col">
          {map}
          {themeRooms}
        </div>
        {inspector}
      </div>
    </>
  );
}
