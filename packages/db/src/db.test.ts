import { newId, type CampaignId } from '@wo/contracts';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  campaignEvents,
  campaigns,
  clocks,
  commit,
  createCampaign,
  createTestDb,
  factions,
  ReferenceDataIntegrityError,
  verifyReferenceData,
  type TestDbHandle,
} from '#index';

describe('packages/db (WO-010, WO-012, WO-013)', () => {
  let handle: TestDbHandle;

  beforeAll(async () => {
    handle = await createTestDb();
  }, 30000);

  afterAll(async () => {
    if (handle) {
      await handle.cleanup();
    }
  }, 30000);

  it('enforces the clock single-owner CHECK constraint (WO-012)', async () => {
    const { campaignId } = await createCampaign(handle.db, {
      authUserId: 'gm-user-1',
      displayName: 'GM',
      name: 'Constraint Lair',
    });

    const factionId = newId();
    await handle.db.insert(factions).values({
      id: factionId,
      campaignId,
      key: 'wardens',
      name: 'Wardens',
      shortName: 'Wardens',
    });

    await expect(
      handle.db.insert(clocks).values({
        id: newId(),
        campaignScopeId: campaignId,
        name: 'Bad Clock Two Owners',
        size: 6,
        filled: 0,
        campaignId,
        factionId,
        gmOnly: false,
      })
    ).rejects.toThrow();

    await expect(
      handle.db.insert(clocks).values({
        id: newId(),
        campaignScopeId: campaignId,
        name: 'Bad Clock Zero Owners',
        size: 6,
        filled: 0,
        gmOnly: false,
      })
    ).rejects.toThrow();

    await expect(
      handle.db.insert(clocks).values({
        id: newId(),
        campaignScopeId: campaignId,
        name: 'Valid Campaign Clock',
        size: 6,
        filled: 2,
        campaignId,
        gmOnly: false,
      })
    ).resolves.toBeDefined();
  });

  it('serializes 50 concurrent writes into gap-free seq 1..50 (WO-013)', async () => {
    const campaignId = newId<CampaignId>();
    await handle.db.insert(campaigns).values({
      id: campaignId,
      name: 'Concurrent Lair',
      joinCode: 'CONC 9X2',
    });

    const published: number[] = [];
    const writes = Array.from({ length: 50 }, (_, index) =>
      commit(
        handle.db,
        async ({ writeEvent }) => {
          await writeEvent(campaignId, null, {
            type: 'dungeon.tier_changed',
            visibility: 'all',
            payload: { tier: index % 5 },
          });
        },
        (_cid, msg) => {
          published.push(msg.seq);
        }
      )
    );

    await Promise.all(writes);

    const rows = await handle.db
      .select({ seq: campaignEvents.seq })
      .from(campaignEvents)
      .where(eq(campaignEvents.campaignId, campaignId));

    const seqs = rows.map((r) => Number(r.seq)).sort((a, b) => a - b);
    expect(seqs).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
    expect(published.sort((a, b) => a - b)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
  });

  it('publishes nothing when a transaction rolls back', async () => {
    const campaignId = newId<CampaignId>();
    await handle.db.insert(campaigns).values({
      id: campaignId,
      name: 'Rollback Lair',
      joinCode: 'ROLL 4B7',
    });

    const published: number[] = [];
    await expect(
      commit(
        handle.db,
        async ({ writeEvent }) => {
          await writeEvent(campaignId, null, {
            type: 'dungeon.tier_changed',
            visibility: 'all',
            payload: { tier: 2 },
          });
          throw new Error('Force rollback');
        },
        (_cid, msg) => {
          published.push(msg.seq);
        }
      )
    ).rejects.toThrow('Force rollback');

    expect(published).toEqual([]);
  });

  it('fails fast with ReferenceDataIntegrityError when reference tables are unseeded', async () => {
    await expect(verifyReferenceData(handle.db)).rejects.toBeInstanceOf(
      ReferenceDataIntegrityError
    );
  });
});
