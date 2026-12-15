import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { RuledList } from '../../molecules/RuledList/RuledList';
import { RuledRow } from '../../molecules/RuledRow/RuledRow';
import type { DungeonThemeRoomsProps } from './DungeonThemeRooms.models';
import './DungeonThemeRooms.styles.css';

/** Theme-specific special room list showing build progress or built status. */
export function DungeonThemeRooms({ themeKey, themeRooms }: DungeonThemeRoomsProps) {
  const { t } = useTranslation();
  const themeLabel = t(`dungeon.themes.${themeKey}`, {
    defaultValue: themeKey.charAt(0).toUpperCase() + themeKey.slice(1),
  });

  return (
    <section>
      <h2>{t('dungeon.themeRoomsTitle', { theme: themeLabel })}</h2>
      <RuledList>
        {themeRooms.map((tr) => {
          const statusLabel =
            tr.status.state === 'built'
              ? t('dungeon.themeStatus.built')
              : tr.status.state === 'building'
                ? t('dungeon.themeStatus.building', {
                    filled: tr.status.filled,
                    size: tr.status.size,
                  })
                : t('dungeon.themeStatus.notStarted');
          return (
            <RuledRow key={tr.key}>
              <div>
                <strong>{tr.name}</strong>
                <div className="wo-subtitle">{tr.materials.join(', ')}</div>
              </div>
              <span
                className={clsx(
                  'wo-dungeon-themes__status',
                  tr.status.state === 'built' && 'wo-dungeon-themes__status--built'
                )}
              >
                {statusLabel}
              </span>
            </RuledRow>
          );
        })}
      </RuledList>
    </section>
  );
}
