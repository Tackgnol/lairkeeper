import { describe, expect, it } from 'vitest';
import {
  campaignEventSchema,
  newId,
  realtimeMessageSchema,
  rollRequestSchema,
  rollResultSchema,
  roleSchema,
  type AdventurerId,
  type CharacterId,
  type ClockId,
  type DutyRequestId,
  type FactionId,
  type FeatureId,
  type InvasionId,
  type MemberId,
  type RaidId,
  type RoomId,
} from '#index';

const sampleIds = {
  memberId: newId<MemberId>(),
  characterId: newId<CharacterId>(),
  clockId: newId<ClockId>(),
  roomId: newId<RoomId>(),
  featureId: newId<FeatureId>(),
  factionId: newId<FactionId>(),
  raidId: newId<RaidId>(),
  invasionId: newId<InvasionId>(),
  adventurerId: newId<AdventurerId>(),
  dutyRequestId: newId<DutyRequestId>(),
};

const sampleRoll = { dice: [2, 5], kept: 5, keptIndex: 1, twoSixes: false };

const validEvents = [
  { type: 'campaign.created', visibility: 'all', payload: { name: 'The Gnawing Deep', themeKey: 'stronghold', joinCode: 'GNAW 7Q4' } },
  { type: 'member.joined', visibility: 'all', payload: { memberId: sampleIds.memberId, displayName: 'Grizzik', role: 'player' } },
  { type: 'member.left', visibility: 'all', payload: { memberId: sampleIds.memberId } },
  { type: 'character.created', visibility: 'all', payload: { characterId: sampleIds.characterId, memberId: sampleIds.memberId, name: 'Grizzik', callingKey: 'crafter' } },
  { type: 'cycle.step_advanced', visibility: 'all', payload: { cycleNumber: 7, step: 2 } },
  { type: 'cycle.step_reverted', visibility: 'all', payload: { cycleNumber: 7, step: 1 } },
  { type: 'roll.made', visibility: 'all', payload: { actorName: 'Grizzik', purpose: 'action', label: 'Tinker', pool: 2, mode: 'app', result: sampleRoll } },
  { type: 'character.stress_changed', visibility: 'all', payload: { characterId: sampleIds.characterId, stress: 4, feral: false } },
  { type: 'character.heart_spent', visibility: 'all', payload: { characterId: sampleIds.characterId, hearts: 1 } },
  { type: 'character.shock_changed', visibility: 'all', payload: { characterId: sampleIds.characterId, shockedAttribute: 'brains', bloodied: false } },
  { type: 'campaign.theme_changed', visibility: 'all', payload: { themeKey: 'forge' } },
  { type: 'character.supply_changed', visibility: 'all', payload: { characterId: sampleIds.characterId, slotIndex: 0, used: true } },
  { type: 'character.downtime_changed', visibility: 'all', payload: { characterId: sampleIds.characterId, activity: null } },
  { type: 'character.active_changed', visibility: 'all', payload: { characterId: sampleIds.characterId, active: false } },
  { type: 'character.xp_marked', visibility: 'all', payload: { characterId: sampleIds.characterId, track: 'wicked', value: 5 } },
  { type: 'clock.created', visibility: 'all', payload: { clockId: sampleIds.clockId, name: 'Build War Room', size: 8, gmOnly: false } },
  { type: 'clock.ticked', visibility: 'all', payload: { clockId: sampleIds.clockId, filled: 5, delta: 1 } },
  { type: 'clock.cleared', visibility: 'gm', payload: { clockId: sampleIds.clockId } },
  { type: 'dungeon.room_built', visibility: 'all', payload: { roomId: sampleIds.roomId, roomKey: 'guard_post', name: 'Guard Post' } },
  { type: 'dungeon.feature_added', visibility: 'all', payload: { featureId: sampleIds.featureId, roomId: sampleIds.roomId, kind: 'trap', tier: 2, description: 'Pendulum blade' } },
  { type: 'dungeon.tier_changed', visibility: 'all', payload: { tier: 2 } },
  { type: 'raid.planned', visibility: 'all', payload: { raidId: sampleIds.raidId, kind: 'setup', targetFactionId: sampleIds.factionId, goal: 'Acquire materials', planKey: 'stealth', goodLootSources: 1 } },
  { type: 'raid.vote_cast', visibility: 'all', payload: { raidId: sampleIds.raidId, memberId: sampleIds.memberId, targetFactionId: sampleIds.factionId, planKey: 'stealth', locked: true } },
  { type: 'raid.resolved', visibility: 'all', payload: { raidId: sampleIds.raidId, lootDice: 3, adventurersTakenOut: 1, goodLootGrabbed: 1, kind: 'setup', succeeded: true } },
  { type: 'fallout.reviewed', visibility: 'all', payload: { kind: 'calamity', pool: 2, answers: { growth: true } } },
  { type: 'fallout.recorded', visibility: 'gm', payload: { kind: 'blowback', severity: 'minor', note: 'Spotted by scout' } },
  { type: 'fallout.pocketed', visibility: 'gm', payload: { kind: 'blowback', severity: 'minor', slotIndex: 0, pocketed: true } },
  { type: 'invasion.started', visibility: 'all', payload: { invasionId: sampleIds.invasionId, name: 'Iron Wardens hunters', entryRoomId: sampleIds.roomId } },
  { type: 'invasion.moved', visibility: 'all', payload: { invasionId: sampleIds.invasionId, toRoomId: sampleIds.roomId, pathingResult: sampleRoll } },
  { type: 'invasion.duty_requested', visibility: 'all', payload: { invasionId: sampleIds.invasionId, requestId: sampleIds.dutyRequestId, featureId: sampleIds.featureId, roomId: sampleIds.roomId, memberId: sampleIds.memberId, pool: 2 } },
  { type: 'invasion.duty_rolled', visibility: 'all', payload: { invasionId: sampleIds.invasionId, featureId: sampleIds.featureId, memberId: sampleIds.memberId, pool: 2, mode: 'app', result: sampleRoll } },
  { type: 'invasion.slash_added', visibility: 'all', payload: { invasionId: sampleIds.invasionId, adventurerId: sampleIds.adventurerId, slashes: 2, takenOut: false } },
  { type: 'invasion.ended', visibility: 'all', payload: { invasionId: sampleIds.invasionId, engagementResult: sampleRoll } },
  { type: 'faction.rolled', visibility: 'all', payload: { factionId: sampleIds.factionId, result: sampleRoll, ticksApplied: 1 } },
  { type: 'faction.tier_changed', visibility: 'all', payload: { factionId: sampleIds.factionId, tier: 3 } },
  { type: 'gm.compel_marked', visibility: 'gm', payload: { characterId: sampleIds.characterId, kind: 'revelry', marked: true } },
  { type: 'gm.note_changed', visibility: 'gm', payload: { scope: 'session', content: 'Keep pressure up' } },
] as const;

describe('packages/contracts', () => {
  it('generates monotonic UUIDv7 identifiers', () => {
    const first = newId();
    const second = newId();
    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(second > first).toBe(true);
  });

  it('validates every campaign event schema and rejects invalid payloads', () => {
    expect(validEvents).toHaveLength(37);
    for (const event of validEvents) {
      expect(campaignEventSchema.safeParse(event).success).toBe(true);
      expect(
        campaignEventSchema.safeParse({
          type: event.type,
          visibility: event.visibility,
          payload: {},
        }).success
      ).toBe(false);
    }
  });

  it('validates core contracts (Role, RollRequest, RollResult, RealtimeMessage)', () => {
    expect(roleSchema.parse('gm')).toBe('gm');
    expect(roleSchema.safeParse('admin').success).toBe(false);
    expect(rollRequestSchema.parse({ purpose: 'action', pool: 2, mode: 'app' })).toEqual({
      purpose: 'action',
      pool: 2,
      mode: 'app',
    });
    expect(rollResultSchema.parse(sampleRoll)).toEqual(sampleRoll);
    expect(realtimeMessageSchema.parse({ seq: 1, type: 'roll.made', visibility: 'all' })).toEqual({
      seq: 1,
      type: 'roll.made',
      visibility: 'all',
    });
  });
});
