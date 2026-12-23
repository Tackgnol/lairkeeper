import fs from 'node:fs/promises';
import path from 'node:path';
import {
  createTestDb,
  getCharacterSheet,
  getCycle,
  getDungeon,
  getFactions,
  getFallout,
  getGmScreen,
  getInvasion,
  getRaidBoard,
  getSetup,
  verifyReferenceData,
  type TestDbHandle,
} from '@wo/db';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seedDataDir, seedDemoCampaign, seedReferenceData } from '#index';

describe('packages/seed (WO-003, WO-011, WO-014)', () => {
  let handle: TestDbHandle;

  beforeAll(async () => {
    handle = await createTestDb();
  }, 30000);

  afterAll(async () => {
    if (handle) {
      await handle.cleanup();
    }
  }, 30000);

  it('parses all 32 JSON files in packages/seed/data (WO-003)', async () => {
    const entries = await fs.readdir(seedDataDir);
    const jsonFiles = entries.filter((name) => name.endsWith('.json'));
    expect(jsonFiles).toHaveLength(32);

    for (const file of jsonFiles) {
      const text = await fs.readFile(path.join(seedDataDir, file), 'utf8');
      expect(() => JSON.parse(text)).not.toThrow();
    }
  });

  it('loads reference tables with exact counts and is idempotent on second run (WO-011)', async () => {
    const first = await seedReferenceData(handle.db);
    expect(first.inserted).toBeGreaterThan(250);
    expect(first.counts).toMatchObject({
      attributes: 3,
      actions: 9,
      callings: 13,
      abilities: 108,
      themes: 5,
      rooms: 46,
      raidPlans: 6,
      raidGoals: 12,
      minionJobs: 18,
      minionUpgrades: 9,
      adventurerClasses: 30,
      gods: 13,
      downtimeActivities: 7,
      cycleSteps: 12,
    });

    const second = await seedReferenceData(handle.db);
    expect(second.inserted).toBe(0);

    await expect(verifyReferenceData(handle.db)).resolves.toBeUndefined();
  }, 30000);

  it('seeds "The Gnawing Deep" demo campaign and populates all screen queries (WO-014)', async () => {
    const demo = await seedDemoCampaign(handle.db);
    expect(demo.joinCode).toBe('GNAW 7Q4');

    const setup = await getSetup(handle.db, demo.campaignId);
    expect(setup?.campaign.name).toBe('The Gnawing Deep');
    expect(setup?.masterPlan).toHaveLength(6);

    const cycle = await getCycle(handle.db, demo.campaignId, true);
    expect(cycle?.characters).toHaveLength(4);
    expect(cycle?.pocketed.filter((p) => p.held)).toHaveLength(1);

    const cyclePlayer = await getCycle(handle.db, demo.campaignId, false);
    expect(cyclePlayer?.pocketed).toHaveLength(0);

    const dungeon = await getDungeon(handle.db, demo.campaignId);
    expect(dungeon?.rooms).toHaveLength(10);
    expect(dungeon?.links).toHaveLength(10);
    expect(dungeon?.features).toHaveLength(6);

    const raid = await getRaidBoard(handle.db, demo.campaignId);
    expect(raid?.factions).toHaveLength(6);
    expect(raid?.votes).toHaveLength(4);

    const fallout = await getFallout(handle.db, demo.campaignId, true);
    expect(fallout?.calamity?.pool).toBe(2);

    const invasion = await getInvasion(handle.db, demo.campaignId, {
      role: 'gm',
      memberId: null,
    });
    expect(invasion?.adventurers).toHaveLength(4);
    expect(invasion?.dutyRequests).toHaveLength(1);

    const factions = await getFactions(handle.db, demo.campaignId, false);
    expect(factions?.factions.every((f) => f.gmNote === '')).toBe(true);

    const gm = await getGmScreen(handle.db, demo.campaignId);
    expect(gm?.gmClocks).toHaveLength(3);
    expect(gm?.majorInvasions).toHaveLength(3);

    const sheet = await getCharacterSheet(handle.db, demo.campaignId, demo.characterIds.grizzik);
    expect(sheet?.character.name).toBe('Grizzik');
    expect(sheet?.abilities).toHaveLength(3);
  });
});
