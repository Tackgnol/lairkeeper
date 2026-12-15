import {
  buildRoomGraph,
  isAdventurerTakenOut,
  isPackAware,
  neighbours,
} from '@wo/rules';
import type { InvasionPageProps } from './InvasionPage.models';

/** Pre-compute derived graph neighbours, alive invaders, map rooms, and aware packs for InvasionPage. */
export function deriveInvasionView(props: Pick<
  InvasionPageProps,
  'invasion' | 'rooms' | 'links' | 'features' | 'packs' | 'adventurers'
>) {
  const graph = buildRoomGraph(props.links);
  const currentRoom =
    props.rooms.find((r) => r.id === props.invasion?.currentRoomId) ?? props.rooms[0] ?? null;
  const neighbourSet = new Set(currentRoom ? neighbours(graph, currentRoom.id) : []);
  const neighbourRooms = props.rooms.filter((r) => neighbourSet.has(r.id));
  const roomFeatures = currentRoom
    ? props.features.filter((f) => f.roomId === currentRoom.id)
    : [];
  const aliveAdventurers = props.adventurers.filter(
    (adv) => !isAdventurerTakenOut(adv.tier, adv.slashes)
  );

  return {
    currentRoom,
    neighbourRooms,
    roomFeatures,
    frontAdventurer: aliveAdventurers[0] ?? null,
    atSanctum: currentRoom?.roomKey === 'sanctum',
    mapRooms: props.rooms.map((r) => ({
      ...r,
      featureTokens: props.features.filter((f) => f.roomId === r.id).map((f) => f.tokenFile),
    })),
    mapPacks: props.packs
      .filter((p): p is typeof p & { roomId: string } => p.roomId !== null)
      .map((p) => ({
        id: p.id,
        name: p.name,
        roomId: p.roomId,
        tokenFile: p.tokenFile,
        aware: currentRoom ? isPackAware(graph, p.roomId, currentRoom.id) : false,
      })),
    invaderTokens: aliveAdventurers.map((a) => ({
      id: a.id,
      name: a.name,
      tokenFile: a.tokenFile,
    })),
  };
}
