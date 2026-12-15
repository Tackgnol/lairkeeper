import { createDb } from '@wo/db';
import { seedDemoCampaign } from '#demo/seed-demo';

const conn = createDb();
seedDemoCampaign(conn.db)
  .then(async (demo) => {
    console.log(`Demo campaign "The Gnawing Deep" ready!`);
    console.log(`Campaign ID: ${demo.campaignId}`);
    console.log(`Join Code:   ${demo.joinCode}`);
    await conn.close();
  })
  .catch(async (err) => {
    console.error(err);
    await conn.close();
    process.exit(1);
  });
