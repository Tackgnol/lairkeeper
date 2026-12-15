import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDb } from '@wo/db';
import { seedReferenceData } from '#loader';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const i18nRulesPath = path.join(rootDir, 'apps/web/app/i18n/en/rules.json');

const conn = createDb();
seedReferenceData(conn.db, { writeI18nRulesPath: i18nRulesPath })
  .then(async (summary) => {
    console.log(`Seed complete: ${summary.inserted} rows inserted`, summary.counts);
    await conn.close();
  })
  .catch(async (err) => {
    console.error(err);
    await conn.close();
    process.exit(1);
  });
