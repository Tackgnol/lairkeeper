import { cycleStepKeyAt } from '@wo/contracts';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useDungeonRoomSelection } from '../../../hooks/use-dungeon-room-selection';
import type { DungeonViewProps } from '../../../lib/dungeon';
import { useGrimoireMoment } from '../../../lib/grimoire';
import { PipTrack } from '../../molecules/PipTrack/PipTrack';
import { DungeonInspector } from '../../organisms/DungeonInspector/DungeonInspector';
import { DungeonMap } from '../../organisms/DungeonMap/DungeonMap';
import { DungeonThemeRooms } from '../../organisms/DungeonThemeRooms/DungeonThemeRooms';
import { GrimoireInfoMark } from '../../organisms/GrimoireInfoMark/GrimoireInfoMark';
import { DesktopShell } from '../../templates/DesktopShell/DesktopShell';
import { DungeonTemplate } from '../../templates/DungeonTemplate/DungeonTemplate';

/** Read-only player and table view of the dungeon map, theme rooms, and room inspector (WO-062). */
export function DungeonPlayerPage({
  layout,
  rooms,
  links,
  features,
  packs,
  dutyOwners,
  themeRooms,
}: DungeonViewProps) {
  const { t } = useTranslation();
  const selection = useDungeonRoomSelection(rooms, features, packs);

  useGrimoireMoment({
    screen: 'dungeon',
    step: cycleStepKeyAt(layout.currentCycleStep),
    values: { tier: layout.dungeonTier },
  });

  return (
    <DesktopShell
      campaignId={layout.campaignId}
      campaignName={layout.campaignName}
      railSubtitle={t('dungeon.railSubtitle', {
        tier: layout.dungeonTier,
        theme: layout.themeKey,
      })}
      currentPath={`/c/${layout.campaignId}/dungeon`}
      firstCharacterId={layout.firstCharacterId}
    >
      <DungeonTemplate
        title={layout.campaignName}
        tierBar={
          <>
            <PipTrack
              label={t('dungeon.tierLabel')}
              max={4}
              value={layout.dungeonTier}
              accent="blood"
              size="lg"
            />
            <GrimoireInfoMark entryKey="dungeon-tier" entryTitle={t('dungeon.tierLabel')} />
            <span className="wo-subtitle">
              {t('dungeon.tierSummary', {
                tier: layout.dungeonTier,
                rooms: rooms.length,
                nextTier: Math.min(4, layout.dungeonTier + 1),
              })}
            </span>
          </>
        }
        headerActions={
          <Link to={`/c/${layout.campaignId}/invasion`} className="wo-btn wo-btn--primary">
            {t('dungeon.runInvasion')}
          </Link>
        }
        map={
          <DungeonMap
            rooms={selection.mapRooms}
            links={links}
            selectedRoomId={selection.selectedRoom?.id}
            onSelectRoom={selection.setSelectedRoomId}
          />
        }
        themeRooms={<DungeonThemeRooms themeKey={layout.themeKey} themeRooms={themeRooms} />}
        inspector={
          selection.selectedRoom ? (
            <DungeonInspector
              room={selection.selectedRoom}
              features={selection.roomFeatures}
              packs={selection.roomPacks}
              dutyOwners={dutyOwners}
              canEdit={false}
            />
          ) : null
        }
      />
    </DesktopShell>
  );
}
