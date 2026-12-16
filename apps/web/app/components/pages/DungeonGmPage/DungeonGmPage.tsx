import { cycleStepKeyAt } from '@wo/contracts';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useDungeonRoomSelection } from '../../../hooks/use-dungeon-room-selection';
import type { DungeonViewProps } from '../../../lib/dungeon';
import { useGrimoireMoment } from '../../../lib/grimoire';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { PipTrack } from '../../molecules/PipTrack/PipTrack';
import { DungeonAddRoomForm } from '../../organisms/DungeonAddRoomForm/DungeonAddRoomForm';
import { DungeonInspector } from '../../organisms/DungeonInspector/DungeonInspector';
import { DungeonMap } from '../../organisms/DungeonMap/DungeonMap';
import { DungeonThemeRooms } from '../../organisms/DungeonThemeRooms/DungeonThemeRooms';
import { GrimoireInfoMark } from '../../organisms/GrimoireInfoMark/GrimoireInfoMark';
import { DesktopShell } from '../../templates/DesktopShell/DesktopShell';
import { DungeonTemplate } from '../../templates/DungeonTemplate/DungeonTemplate';
import { useDungeonGmActions } from './DungeonGmPage.hooks';

/** GM dungeon builder with interactive tier pips, room drawer, editable map, and defense editor (WO-062). */
export function DungeonGmPage({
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
  const gm = useDungeonGmActions();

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
              interactive
              onSelect={gm.setTier}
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
          <>
            <InkButton variant="secondary" onPress={gm.toggleDrawingRoom}>
              {t('dungeon.drawRoom')}
            </InkButton>
            <Link to={`/c/${layout.campaignId}/invasion`} className="wo-btn wo-btn--primary">
              {t('dungeon.runInvasion')}
            </Link>
          </>
        }
        drawer={
          gm.drawingRoom ? (
            <DungeonAddRoomForm
              rooms={rooms}
              defaultLinkRoomId={selection.selectedRoom?.id ?? ''}
              onClose={gm.closeDrawingRoom}
            />
          ) : null
        }
        map={
          <DungeonMap
            rooms={selection.mapRooms}
            links={links}
            selectedRoomId={selection.selectedRoom?.id}
            onSelectRoom={selection.setSelectedRoomId}
            editable
            onMoveRoom={gm.moveRoom}
            onConnectRooms={gm.connectRooms}
            onDeleteLink={gm.deleteLink}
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
              canEdit
            />
          ) : null
        }
      />
    </DesktopShell>
  );
}
