import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { createDb, type Database } from '#client';

export const migrationsFolder = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../migrations'
);

/** Run all generated Drizzle SQL migrations against the provided database. */
export async function runMigrations(db: Database): Promise<void> {
  await migrate(db, { migrationsFolder });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const conn = createDb();
  runMigrations(conn.db)
    .then(async () => {
      console.log('Migrations applied successfully');
      await conn.close();
    })
    .catch(async (err) => {
      console.error(err);
      await conn.close();
      process.exit(1);
    });
}
