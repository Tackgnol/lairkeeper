import { DUTY_REQUEST_STATUS, newId, type CampaignId, type MemberId } from '@wo/contracts';
import {
  adventurers,
  campaigns,
  characterAbilities,
  characters,
  clocks,
  compelMarks,
  dungeonFeatures,
  dungeonRooms,
  dutyRequests,
  factions,
  falloutRecords,
  gmNotes,
  invasions,
  majorInvasions,
  masterPlanSteps,
  members,
  minionPacks,
  pocketedFallouts,
  raidVotes,
  raids,
  roomLinks,
  user,
  type Database,
} from '@wo/db';
import { eq } from 'drizzle-orm';

export interface DemoCampaignIds {
  campaignId: CampaignId;
  joinCode: string;
  gmUserId: string;
  gmMemberId: MemberId;
  playerMemberIds: {
    grizzik: MemberId;
    skarra: MemberId;
    mallus: MemberId;
    vex: MemberId;
  };
  characterIds: {
    grizzik: string;
    skarra: string;
    mallus: string;
    vex: string;
  };
  invasionId: string;
  pendingDutyRequestId: string;
}

function demoUuid(group: number, index: number): string {
  return `01900000-0000-7000-8000-${String(group).padStart(4, '0')}${String(index).padStart(8, '0')}`;
}

export const DEMO_JOIN_CODE = 'GNAW 7Q4';
export const DEMO_GM_USER_ID = 'demo-gm-user';
export const DEMO_PLAYER_USER_IDS = {
  grizzik: 'demo-player-grizzik',
  skarra: 'demo-player-skarra',
  mallus: 'demo-player-mallus',
  vex: 'demo-player-vex',
} as const;

/** Create or return "The Gnawing Deep" demo campaign matching all 13 design artboards (WO-014). */
export async function seedDemoCampaign(db: Database): Promise<DemoCampaignIds> {
  const existing = await db
    .select()
    .from(campaigns)
    .where(eq(campaigns.joinCode, DEMO_JOIN_CODE));

  if (existing[0]) {
    await db.delete(campaigns).where(eq(campaigns.id, existing[0].id));
  }

  const demoUsers = [
    { id: DEMO_GM_USER_ID, name: 'Dungeon Master', email: 'gm@lairkeeper.local' },
    { id: DEMO_PLAYER_USER_IDS.grizzik, name: 'Grizzik Player', email: 'grizzik@lairkeeper.local' },
    { id: DEMO_PLAYER_USER_IDS.skarra, name: 'Skarra Player', email: 'skarra@lairkeeper.local' },
    { id: DEMO_PLAYER_USER_IDS.mallus, name: 'Mallus Player', email: 'mallus@lairkeeper.local' },
    { id: DEMO_PLAYER_USER_IDS.vex, name: 'Vex Player', email: 'vex@lairkeeper.local' },
  ];

  for (const u of demoUsers) {
    await db
      .insert(user)
      .values({ id: u.id, name: u.name, email: u.email, emailVerified: true, isAnonymous: false })
      .onConflictDoNothing({ target: user.id });
  }

  const campaignId = newId<CampaignId>();
  const gmMemberId = newId<MemberId>();
  const grizzikMemberId = newId<MemberId>();
  const skarraMemberId = newId<MemberId>();
  const mallusMemberId = newId<MemberId>();
  const vexMemberId = newId<MemberId>();

  await db.insert(campaigns).values({
    id: campaignId,
    name: 'The Gnawing Deep',
    themeKey: 'stronghold',
    dungeonTier: 2,
    hoardGold: 7,
    cycleNumber: 7,
    currentCycleStep: 2,
    sessionNumber: 9,
    joinCode: DEMO_JOIN_CODE,
    seq: 1,
    playersVoteOnRaids: true,
    startingActionDots: 7,
    impsTrait: 'Surly',
    impsDowntimeDetail: 'Build Smithy, tier 2 room (2 of 4)',
    lastRecoverySummary: [
      'Stress, shock and bloodied cleared on all four.',
      '7 supply slots and 6 defenses refreshed.',
      'The Altar and Bonded Spirit are ready again.',
      'A tier 2 gelatinous cube crawled into the empty creature lair.',
      'Loot roll, 3d: +1 gold and a valuable item for the hoard.',
    ],
  });

  await db.insert(members).values([
    { id: gmMemberId, campaignId, authUserId: DEMO_GM_USER_ID, role: 'gm', displayName: 'GM', colour: '#7E1A14' },
    { id: grizzikMemberId, campaignId, authUserId: DEMO_PLAYER_USER_IDS.grizzik, role: 'player', displayName: 'Grizzik', colour: '#7E1A14' },
    { id: skarraMemberId, campaignId, authUserId: DEMO_PLAYER_USER_IDS.skarra, role: 'player', displayName: 'Skarra', colour: '#2F4A2B' },
    { id: mallusMemberId, campaignId, authUserId: DEMO_PLAYER_USER_IDS.mallus, role: 'player', displayName: 'Mallus', colour: '#524D51' },
    { id: vexMemberId, campaignId, authUserId: DEMO_PLAYER_USER_IDS.vex, role: 'player', displayName: 'Vex', colour: '#6A332D' },
  ]);

  const planRows = [
    { position: 0, text: 'Bring the hill goblins under our banner', completed: true, isFinalGoal: false },
    { position: 1, text: "Steal the Wardens' map of the old mines", completed: true, isFinalGoal: false },
    { position: 2, text: '', completed: false, isFinalGoal: false },
    { position: 3, text: '', completed: false, isFinalGoal: false },
    { position: 4, text: '', completed: false, isFinalGoal: false },
    { position: 5, text: 'Seize the Iron Pass and rule the Quiet Valley', completed: false, isFinalGoal: true },
  ];
  await db.insert(masterPlanSteps).values(planRows.map((p) => ({ id: newId(), campaignId, ...p })));

  const grizzikId = newId();
  const skarraId = newId();
  const mallusId = newId();
  const vexId = newId();

  await db.insert(characters).values([
    {
      id: grizzikId,
      campaignId,
      memberId: grizzikMemberId,
      callingKey: 'crafter',
      race: 'Demon',
      name: 'Grizzik',
      look: 'Soot-stained horns, brass goggles',
      impulse: 'Obsessed',
      revelry: 'Gambling',
      vileFriend: 'Old Mother Rust',
      stress: 4,
      feral: false,
      hearts: 2,
      gold: 2,
      wickedXp: 5,
      recklessXp: 1,
      shockedAttribute: 'brains',
      bloodied: false,
      dead: false,
      callingState: {
        calling: 'crafter',
        prototypeClockName: 'Boomstick',
        prototypeClockFilled: 3,
        prototypeClockSize: 8,
      },
      actionRatings: {
        scan: 1,
        tinker: 3,
        trick: 1,
        finesse: 2,
        skulk: 1,
        smash: 0,
        banter: 0,
        invoke: 1,
        threaten: 1,
      },
      gear: [
        { name: 'Field alchemy kit', tokenFile: 'tok-cauldron.png' },
        { name: "Tinker's hammer", tokenFile: 'tok-anvil.png' },
        { name: 'Locked satchel', tokenFile: 'tok-chest.png' },
        { name: 'Grappling claw' },
      ],
      supply: [
        { label: 'Glowstick', used: false },
        { label: '', used: false },
      ],
      downtimeActivity: 'craft',
      downtimeDetail: 'Boomstick, tier 3 contraption',
      downtimeDone: false,
      portraitFile: 'pc-grizzik.png',
      raceTokenFile: 'tok-race-demon.png',
    },
    {
      id: skarraId,
      campaignId,
      memberId: skarraMemberId,
      callingKey: 'marauder',
      race: 'Orc',
      name: 'Skarra',
      look: 'Notched cleaver, iron pauldrons',
      impulse: 'Cruel',
      revelry: 'Violence',
      vileFriend: 'Bork the Butcher',
      stress: 2,
      feral: false,
      hearts: 2,
      gold: 1,
      wickedXp: 3,
      recklessXp: 2,
      shockedAttribute: null,
      bloodied: false,
      dead: false,
      callingState: { calling: 'marauder', companionUpgrades: [] },
      actionRatings: {
        scan: 1,
        tinker: 0,
        trick: 0,
        finesse: 1,
        skulk: 1,
        smash: 3,
        banter: 0,
        invoke: 0,
        threaten: 2,
      },
      gear: [{ name: 'Heavy cleaver' }, { name: 'Spiked shield' }],
      supply: [
        { label: 'Bandages', used: false },
        { label: '', used: false },
      ],
      downtimeActivity: 'recruit',
      downtimeDetail: '6 orc grunts, paid 1 gold',
      downtimeDone: true,
      portraitFile: 'pc-skarra.png',
      raceTokenFile: 'tok-race-orc.png',
    },
    {
      id: mallusId,
      campaignId,
      memberId: mallusMemberId,
      callingKey: 'zealot',
      race: 'Demon',
      name: 'Mallus',
      look: 'Ash-smeared vestments, iron censer',
      impulse: 'Vengeful',
      revelry: 'Worship',
      vileFriend: 'Brother Cinder',
      stress: 1,
      feral: false,
      hearts: 2,
      gold: 2,
      wickedXp: 4,
      recklessXp: 0,
      shockedAttribute: null,
      bloodied: false,
      dead: false,
      callingState: {
        calling: 'zealot',
        deityKey: 'talazar',
        domains: ['Blood', 'War'],
        defilerClockFilled: 1,
      },
      actionRatings: {
        scan: 1,
        tinker: 0,
        trick: 1,
        finesse: 0,
        skulk: 0,
        smash: 1,
        banter: 1,
        invoke: 3,
        threaten: 1,
      },
      gear: [{ name: 'Blood censer' }, { name: 'Unholy idol' }],
      supply: [
        { label: 'Ritual chalk', used: false },
        { label: '', used: false },
      ],
      downtimeActivity: 'incant',
      downtimeDetail: 'Blood Moon, tier 2 ritual: sacrifice and timing',
      downtimeDone: false,
      portraitFile: 'pc-mallus.png',
      raceTokenFile: 'tok-race-demon.png',
    },
    {
      id: vexId,
      campaignId,
      memberId: vexMemberId,
      callingKey: 'warlock',
      race: 'Kobold',
      name: 'Vex',
      look: 'Tattered cloak, bone talismans',
      impulse: 'Paranoid',
      revelry: 'Occult',
      vileFriend: 'Squeak the Fence',
      stress: 5,
      feral: false,
      hearts: 1,
      gold: 1,
      wickedXp: 2,
      recklessXp: 1,
      shockedAttribute: null,
      bloodied: false,
      dead: false,
      callingState: {
        calling: 'warlock',
        magicPaths: ['necromancy'],
        reapedSoul: true,
        familiarName: 'Skitter',
        familiarActions: ['scan'],
      },
      actionRatings: {
        scan: 2,
        tinker: 1,
        trick: 2,
        finesse: 1,
        skulk: 2,
        smash: 0,
        banter: 0,
        invoke: 2,
        threaten: 0,
      },
      gear: [{ name: 'Bone wand' }, { name: 'Soul jar' }],
      supply: [
        { label: 'Smoke bomb', used: false },
        { label: '', used: false },
      ],
      downtimeActivity: null,
      downtimeDetail: '',
      downtimeDone: false,
      portraitFile: 'pc-vex.png',
      raceTokenFile: 'tok-race-kobold.png',
    },
  ]);

  await db.insert(characterAbilities).values([
    {
      id: newId(),
      characterId: grizzikId,
      abilityKey: 'ingenuity',
      name: 'Ingenuity',
      effect: 'You can always pull a clever contraption or Jury-rigged fix out of your pack for 1 stress.',
      core: true,
    },
    {
      id: newId(),
      characterId: grizzikId,
      abilityKey: 'monster_science',
      name: 'Monster Science',
      effect: 'You may craft strange contraptions and unstable concoctions during downtime.',
      core: false,
    },
    {
      id: newId(),
      characterId: grizzikId,
      abilityKey: 'prototype',
      name: 'Prototype',
      effect: 'Maintain a special project clock for an experimental invention.',
      core: false,
    },
    {
      id: newId(),
      characterId: skarraId,
      abilityKey: 'reckless_abandon',
      name: 'Reckless Abandon',
      effect: 'Take +1d when wading headfirst into overwhelming odds.',
      core: true,
    },
    {
      id: newId(),
      characterId: mallusId,
      abilityKey: 'divine_favor',
      name: 'Divine Favor',
      effect: 'Invoke your dark god to bless allies or curse foes.',
      core: true,
    },
    {
      id: newId(),
      characterId: vexId,
      abilityKey: 'sorcery',
      name: 'Sorcery',
      effect: 'Channel dark magic paths to reshape the scene.',
      core: true,
    },
  ]);

  const roomDefs = [
    { key: 'entrance', roomKey: 'entrance', name: 'Entrance', kind: 'Entrance', effect: 'Where every raid departs and every invasion begins.', x: 20, y: 200, width: 168, height: 104, tilt: -0.8, tier: 1, isBuilding: false, buildFilled: 0, buildSize: 0, traits: ['Dim', 'echoing'], glyph: 'tok-room-entrance.png' },
    { key: 'guard', roomKey: 'guard_post', name: 'Guard Post', kind: 'Room, tier 2', effect: 'Minions stationed here get +1d on defense rolls.', x: 244, y: 200, width: 168, height: 104, tilt: 0.6, tier: 2, isBuilding: false, buildFilled: 0, buildSize: 0, traits: ['Noisy', 'smelly'], glyph: 'tok-room-guard.png' },
    { key: 'clair', roomKey: 'creature_lair', name: 'Creature Lair', kind: 'Creature lair', effect: 'Attracts a new dungeon-tier creature during recovery if empty.', x: 244, y: 32, width: 168, height: 104, tilt: -0.4, tier: 2, isBuilding: false, buildFilled: 0, buildSize: 0, traits: ['Cold', 'smelly'], glyph: 'tok-room-clair.png' },
    { key: 'prison', roomKey: 'prison', name: 'Prison', kind: 'Room, tier 2', effect: 'Holds up to 4 captives for ransom or torture.', x: 244, y: 368, width: 168, height: 104, tilt: 0.9, tier: 2, isBuilding: false, buildFilled: 0, buildSize: 0, traits: ['Dim', 'silent'], glyph: 'tok-room-prison.png' },
    { key: 'pit', roomKey: 'fighting_pit', name: 'Fighting Pit', kind: 'Stronghold room', effect: 'Minions train here; counts as a defense during invasions.', x: 468, y: 66, width: 168, height: 104, tilt: -0.6, tier: 2, isBuilding: false, buildFilled: 0, buildSize: 0, traits: ['Noisy', 'hot'], glyph: 'tok-room-pit.png' },
    { key: 'barracks', roomKey: 'barracks', name: 'Barracks', kind: 'Stronghold room', effect: 'Houses the Warband and arms them for battle.', x: 468, y: 334, width: 168, height: 104, tilt: 0.5, tier: 2, isBuilding: false, buildFilled: 0, buildSize: 0, traits: ['Cluttered', 'smelly'], glyph: 'tok-room-barracks.png' },
    { key: 'war', roomKey: 'war_room', name: 'War Room', kind: 'Stronghold room, being built: 5 of 8', effect: 'Grants +1d to raid planning and engagement rolls once built.', x: 692, y: 66, width: 168, height: 104, tilt: -0.9, tier: 3, isBuilding: true, buildFilled: 5, buildSize: 8, traits: ['Not built yet'], glyph: 'tok-room-war.png' },
    { key: 'mlair', roomKey: 'minion_lair', name: 'Minion Lair', kind: 'Room, tier 2', effect: 'Houses a minion pack and adds 2 atmospheric traits.', x: 692, y: 334, width: 168, height: 104, tilt: 0.4, tier: 2, isBuilding: false, buildFilled: 0, buildSize: 0, traits: ['Cluttered', 'spooky'], glyph: 'tok-room-mlair.png' },
    { key: 'stair', roomKey: 'stairway', name: 'Stairway', kind: 'Room, tier 2', effect: 'Links dungeon tiers and bottlenecks invaders.', x: 692, y: 200, width: 168, height: 104, tilt: -0.5, tier: 2, isBuilding: false, buildFilled: 0, buildSize: 0, traits: ['Crumbling'], glyph: 'tok-room-stairs.png' },
    { key: 'sanctum', roomKey: 'sanctum', name: 'Sanctum', kind: 'Sanctum · hoard of 7 gold', effect: 'Heart of the lair where the hoard and wicked ones wait.', x: 916, y: 200, width: 168, height: 104, tilt: 0.7, tier: 2, isBuilding: false, buildFilled: 0, buildSize: 0, traits: ['Bright', 'spooky'], glyph: 'tok-room-sanctum.png' },
  ];

  const roomIds = new Map<string, string>();
  for (const [idx, r] of roomDefs.entries()) {
    // Deterministic UUIDv7s so Rough.js room/corridor seeds stay identical across fresh CI database seeds.
    const id = demoUuid(1, idx + 1);
    roomIds.set(r.key, id);
    await db.insert(dungeonRooms).values({
      id,
      campaignId,
      roomKey: r.roomKey,
      name: r.name,
      kind: r.kind,
      effect: r.effect,
      level: 1,
      x: r.x,
      y: r.y,
      width: r.width,
      height: r.height,
      tilt: r.tilt,
      tier: r.tier,
      isBuilding: r.isBuilding,
      buildFilled: r.buildFilled,
      buildSize: r.buildSize,
      atmosphericTraits: r.traits,
      glyphFile: r.glyph,
    });
  }

  const linkPairs: Array<[string, string]> = [
    ['entrance', 'guard'],
    ['guard', 'clair'],
    ['guard', 'prison'],
    ['guard', 'pit'],
    ['guard', 'barracks'],
    ['pit', 'war'],
    ['barracks', 'mlair'],
    ['pit', 'stair'],
    ['barracks', 'stair'],
    ['stair', 'sanctum'],
  ];

  await db.insert(roomLinks).values(
    linkPairs.map(([a, b], idx) => ({
      id: demoUuid(2, idx + 1),
      campaignId,
      fromRoomId: roomIds.get(a)!,
      toRoomId: roomIds.get(b)!,
    }))
  );

  const pendulumFeatureId = newId();
  await db.insert(dungeonFeatures).values([
    {
      id: newId(),
      campaignId,
      roomId: roomIds.get('entrance')!,
      kind: 'lock',
      tier: 1,
      description: 'Rotting wood door, barred',
      parts: { material: 'Rotting wood', mechanism: 'Barred' },
      dutyMemberId: vexMemberId,
      timesUsedThisInvasion: 1,
      tokenFile: 'tok-lock-1.png',
    },
    {
      id: pendulumFeatureId,
      campaignId,
      roomId: roomIds.get('guard')!,
      kind: 'trap',
      tier: 2,
      description: 'Pendulum blade on a tripwire',
      parts: { mechanism: 'Pendulum blade', trigger: 'Tripwire' },
      dutyMemberId: skarraMemberId,
      timesUsedThisInvasion: 0,
      tokenFile: 'tok-mech-pendulum.png',
    },
    {
      id: newId(),
      campaignId,
      roomId: roomIds.get('guard')!,
      kind: 'lock',
      tier: 2,
      description: 'Iron door with a padlock',
      parts: { material: 'Iron', mechanism: 'Padlock' },
      dutyMemberId: vexMemberId,
      timesUsedThisInvasion: 0,
      tokenFile: 'tok-lock-2.png',
    },
    {
      id: newId(),
      campaignId,
      roomId: roomIds.get('clair')!,
      kind: 'creature',
      tier: 2,
      description: 'Gelatinous cube: oozing, corrosive',
      parts: { traits: 'Oozing, corrosive' },
      dutyMemberId: grizzikMemberId,
      timesUsedThisInvasion: 0,
      tokenFile: 'tok-creature-2.png',
    },
    {
      id: newId(),
      campaignId,
      roomId: roomIds.get('pit')!,
      kind: 'trick',
      tier: 1,
      description: 'A fake champion taunts invaders into the pit',
      parts: {},
      dutyMemberId: mallusMemberId,
      timesUsedThisInvasion: 0,
      tokenFile: 'tok-trick-1.png',
    },
    {
      id: newId(),
      campaignId,
      roomId: roomIds.get('stair')!,
      kind: 'trap',
      tier: 1,
      description: 'Spikes under a pressure plate',
      parts: { mechanism: 'Spikes', trigger: 'Pressure plate' },
      dutyMemberId: grizzikMemberId,
      timesUsedThisInvasion: 0,
      tokenFile: 'tok-mech-spikes.png',
    },
  ]);

  await db.insert(minionPacks).values([
    {
      id: newId(),
      campaignId,
      ownerCharacterId: grizzikId,
      roomId: roomIds.get('sanctum')!,
      name: '5 goblin workers',
      kind: 'pack',
      count: 5,
      jobKey: 'tinkers',
      summary: 'Tinker 2d · Trained in crafting · impulse: lazy',
      tokenFile: 'mtok-goblin.png',
    },
    {
      id: newId(),
      campaignId,
      ownerCharacterId: skarraId,
      roomId: roomIds.get('guard')!,
      name: "Skarra's 6 orc grunts",
      kind: 'pack',
      count: 6,
      jobKey: 'marauders',
      summary: 'Smash 2d · Brutal · stationed at Guard Post',
      tokenFile: 'mtok-orc.png',
    },
    {
      id: newId(),
      campaignId,
      ownerCharacterId: null,
      roomId: roomIds.get('pit')!,
      name: 'The Warband, 12 goblins',
      kind: 'warband',
      count: 12,
      jobKey: 'marauders',
      summary: 'Stronghold warband · stationed at Fighting Pit',
      tokenFile: 'mtok-goblin.png',
    },
  ]);

  const factionDefs = [
    { key: 'iron', name: 'The Iron Wardens', shortName: 'Iron Wardens', alignment: 'light' as const, stance: 'Light · monster hunters', tier: 3, mapX: 36.4, mapY: 18.4, gmNote: 'Sent the paladins. Hate you personally since the chapel.', clockName: 'Purge the hill tribes', clockSize: 6, clockFilled: 3 },
    { key: 'tower', name: 'The Azure Tower', shortName: 'Azure Tower', alignment: 'neutral' as const, stance: 'Neutral · arcane college', tier: 3, mapX: 82.3, mapY: 30.7, gmNote: 'When the lens is done, they can see into your dungeon.', clockName: 'Finish the great scrying lens', clockSize: 8, clockFilled: 5 },
    { key: 'grave', name: 'The Gravecourt', shortName: 'Gravecourt', alignment: 'dark' as const, stance: 'Dark · rival monsters', tier: 2, mapX: 81.8, mapY: 43.0, gmNote: 'Could be bargained with, or blamed.', clockName: 'Raid Ashford Docks', clockSize: 6, clockFilled: 4 },
    { key: 'ashford', name: 'Ashford Docks', shortName: 'Ashford Docks', alignment: 'neutral' as const, stance: 'Neutral · river port', tier: 2, mapX: 67.3, mapY: 68.8, gmNote: 'Supplies the Wardens every week.', clockName: 'Hire guards for the barges', clockSize: 4, clockFilled: 2 },
    { key: 'thorn', name: 'The Thornwood Elves', shortName: 'Thornwood Elves', alignment: 'light' as const, stance: 'Light · forest wardens', tier: 2, mapX: 37.3, mapY: 84.8, gmNote: "Tracking Skarra's grunts through the woods.", clockName: 'Find the goblin warren', clockSize: 6, clockFilled: 2 },
    { key: 'mill', name: 'Millbrook', shortName: 'Millbrook', alignment: 'light' as const, stance: 'Light · farmers', tier: 1, mapX: 19.1, mapY: 52.8, gmNote: 'Will send for the Wardens when scared.', clockName: 'Fortify the village', clockSize: 4, clockFilled: 1 },
  ];

  const factionIds = new Map<string, string>();
  for (const f of factionDefs) {
    const id = newId();
    factionIds.set(f.key, id);
    await db.insert(factions).values({
      id,
      campaignId,
      key: f.key,
      name: f.name,
      shortName: f.shortName,
      alignment: f.alignment,
      stance: f.stance,
      tier: f.tier,
      mapX: f.mapX,
      mapY: f.mapY,
      gmNote: f.gmNote,
    });
    await db.insert(clocks).values({
      id: newId(),
      campaignScopeId: campaignId,
      name: f.clockName,
      subtitle: `${f.shortName}, tier ${f.tier}`,
      size: f.clockSize,
      filled: f.clockFilled,
      factionId: id,
      gmOnly: false,
    });
  }

  await db.insert(clocks).values([
    {
      id: newId(),
      campaignScopeId: campaignId,
      name: 'Build the War Room',
      subtitle: 'Dungeon project',
      size: 8,
      filled: 5,
      campaignId,
      gmOnly: false,
      iconFile: 'tok-room-war.png',
    },
    {
      id: newId(),
      campaignScopeId: campaignId,
      name: 'Build the Smithy',
      subtitle: 'Imps project',
      size: 4,
      filled: 2,
      campaignId,
      gmOnly: false,
      iconFile: 'imp-building.png',
    },
    {
      id: newId(),
      campaignScopeId: campaignId,
      name: 'Boomstick',
      subtitle: 'Tier 3 contraption',
      size: 8,
      filled: 3,
      characterId: grizzikId,
      gmOnly: false,
    },
    {
      id: newId(),
      campaignScopeId: campaignId,
      name: 'Blood Moon ritual',
      subtitle: 'Tier 2 ritual: sacrifice and timing',
      size: 4,
      filled: 1,
      characterId: mallusId,
      gmOnly: false,
    },
    {
      id: newId(),
      campaignScopeId: campaignId,
      name: 'The paladins march',
      subtitle: 'GM clock',
      size: 6,
      filled: 2,
      campaignId,
      gmOnly: true,
      iconFile: 'adv-knight.png',
    },
    {
      id: newId(),
      campaignScopeId: campaignId,
      name: 'Old Mother Rust wants her due',
      subtitle: 'GM clock',
      size: 4,
      filled: 3,
      campaignId,
      gmOnly: true,
    },
    {
      id: newId(),
      campaignScopeId: campaignId,
      name: 'Something stirs below level 2',
      subtitle: 'GM clock',
      size: 8,
      filled: 1,
      campaignId,
      gmOnly: true,
    },
  ]);

  const raidId = newId();
  await db.insert(raids).values({
    id: raidId,
    campaignId,
    cycleNumber: 7,
    targetFactionId: factionIds.get('iron')!,
    goal: 'Acquire materials for a room',
    planKey: 'stealth',
    goodLootSources: 1,
    status: 'planning',
    lootDice: 3,
    setupCompleted: false,
  });

  await db.insert(raidVotes).values([
    { id: newId(), raidId, memberId: grizzikMemberId, targetFactionId: factionIds.get('iron')!, planKey: 'stealth', locked: true },
    { id: newId(), raidId, memberId: skarraMemberId, targetFactionId: factionIds.get('iron')!, planKey: 'assault', locked: true },
    { id: newId(), raidId, memberId: mallusMemberId, targetFactionId: factionIds.get('tower')!, planKey: 'stealth', locked: true },
    { id: newId(), raidId, memberId: vexMemberId, targetFactionId: factionIds.get('iron')!, planKey: 'stealth', locked: false },
  ]);

  await db.insert(falloutRecords).values([
    {
      id: newId(),
      campaignId,
      cycleNumber: 7,
      kind: 'calamity',
      pool: 2,
      reviewState: { atmosphere: false, growth: true, hierarchy: false, loot_and_revelry: false, worthy_masters: false },
      lastRoll: null,
      severity: null,
      note: '',
    },
    {
      id: newId(),
      campaignId,
      cycleNumber: 7,
      kind: 'blowback',
      pool: 2,
      reviewState: { reviewTier: 2 },
      lastRoll: null,
      severity: null,
      note: '',
    },
  ]);

  for (const kind of ['calamity', 'blowback'] as const) {
    for (const severity of ['minor', 'major'] as const) {
      for (let slotIndex = 0; slotIndex < 4; slotIndex += 1) {
        const isHeld = kind === 'blowback' && severity === 'minor' && slotIndex === 0;
        await db.insert(pocketedFallouts).values({
          id: newId(),
          campaignId,
          kind,
          severity,
          slotIndex,
          held: isHeld,
          note: isHeld ? 'The Wardens know the goblins came from the hills.' : '',
        });
      }
    }
  }

  const invasionId = newId();
  await db.insert(invasions).values({
    id: invasionId,
    campaignId,
    name: 'Iron Wardens hunters',
    subtitle: "Major invasion 2 of 6 · an Iron Wardens hunting party, from last cycle's blowback · the wicked ones wait in the sanctum",
    active: true,
    currentRoomId: roomIds.get('guard')!,
    visitedRoomIds: [roomIds.get('entrance')!, roomIds.get('guard')!],
    majorInvasionIndex: 2,
    log: [
      { id: newId(), text: 'Guard Post entered — pathing 2d', dice: [2, 5], kept: 5 },
      { id: newId(), text: 'Entrance — Vex rolled Rotting wood door (1d) · 1 slash on Ser Aldric', dice: [5], kept: 5 },
    ],
  });

  await db.insert(adventurers).values([
    {
      id: newId(),
      invasionId,
      name: 'Ser Aldric',
      classKey: 'knight',
      tier: 3,
      slashes: 1,
      traitsNote: 'Brave, arrogant · wants justice',
      gmNotes: 'Passive: plate armour. Moves: shield wall, charge, rally',
      figureFile: 'adv-knight.png',
      tokenFile: 'atok-knight.png',
      positionOrder: 0,
    },
    {
      id: newId(),
      invasionId,
      name: 'Mirelle',
      classKey: 'cleric',
      tier: 2,
      slashes: 0,
      traitsNote: 'Devout, naive · wants respect',
      gmNotes: 'Passive: turns undead. Moves: heal, smite, sanctuary',
      figureFile: 'afig-cleric.png',
      tokenFile: 'atok-cleric.png',
      positionOrder: 1,
    },
    {
      id: newId(),
      invasionId,
      name: 'Tamsin',
      classKey: 'ranger',
      tier: 2,
      slashes: 0,
      traitsNote: 'Keen-eyed, greedy · wants riches',
      gmNotes: 'Passive: tracks anything. Moves: volley, snare, vanish',
      figureFile: 'afig-ranger.png',
      tokenFile: 'atok-ranger.png',
      positionOrder: 2,
    },
    {
      id: newId(),
      invasionId,
      name: 'Ysolde',
      classKey: 'illusionist',
      tier: 1,
      slashes: 0,
      traitsNote: 'Curious, cowardly · wants exploration',
      gmNotes: 'Passive: sees through tricks. Moves: mirror image, blind, phantasm',
      figureFile: 'afig-illusionist.png',
      tokenFile: 'atok-illusionist.png',
      positionOrder: 3,
    },
  ]);

  const pendingDutyRequestId = newId();
  await db.insert(dutyRequests).values({
    id: pendingDutyRequestId,
    campaignId,
    invasionId,
    featureId: pendulumFeatureId,
    roomId: roomIds.get('guard')!,
    memberId: skarraMemberId,
    pool: 2,
    status: DUTY_REQUEST_STATUS.Pending,
  });

  await db.insert(compelMarks).values([
    {
      id: newId(),
      campaignId,
      sessionNumber: 9,
      characterId: grizzikId,
      kind: 'revelry',
      key: `${grizzikId}_revelry`,
      marked: true,
    },
    {
      id: newId(),
      campaignId,
      sessionNumber: 9,
      characterId: null,
      kind: 'reminder',
      key: 'roll_imps_downtime',
      marked: true,
    },
  ]);

  await db.insert(gmNotes).values({
    id: newId(),
    campaignId,
    scope: 'session',
    content: 'The Azure Tower scrying lens is 3 ticks away. Old Mother Rust will ask for a favour before the raid.',
  });

  await db.insert(majorInvasions).values([
    { id: newId(), campaignId, position: 1, title: 'Millbrook militia, tier 1', tier: 1, status: 'repelled' },
    { id: newId(), campaignId, position: 2, title: 'Iron Wardens hunters, tier 3', tier: 3, status: 'underway', tokenFile: 'atok-knight.png' },
    { id: newId(), campaignId, position: 3, title: 'Plan the next, tougher one', tier: 3, status: 'planned' },
  ]);

  return {
    campaignId,
    joinCode: DEMO_JOIN_CODE,
    gmUserId: DEMO_GM_USER_ID,
    gmMemberId,
    playerMemberIds: {
      grizzik: grizzikMemberId,
      skarra: skarraMemberId,
      mallus: mallusMemberId,
      vex: vexMemberId,
    },
    characterIds: {
      grizzik: grizzikId,
      skarra: skarraId,
      mallus: mallusId,
      vex: vexId,
    },
    invasionId,
    pendingDutyRequestId,
  };
}
