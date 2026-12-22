import { RAID_KIND, RAID_KINDS, type RaidKind } from '@wo/contracts';

/** List the kinds a GM can pick; pillaging appears only once a setup raid has opened the way. */
export function availableRaidKinds(raid: { kind: RaidKind; setupReady: boolean }): RaidKind[] {
  return RAID_KINDS.filter(
    (kind) => kind !== RAID_KIND.Pillage || raid.setupReady || raid.kind === RAID_KIND.Pillage
  );
}
