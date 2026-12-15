import { randomBytes } from 'node:crypto';
import postgres from 'postgres';
import { createDb, type DatabaseConnection } from '#client';
import { runMigrations } from '#migrate';

export interface TestDbHandle extends DatabaseConnection {
  dbName: string;
  cleanup: () => Promise<void>;
}

/** Create an isolated throwaway PostgreSQL database, apply migrations, and return a cleanup handle. */
export async function createTestDb(adminUrl?: string): Promise<TestDbHandle> {
  const baseUrl =
    adminUrl ??
    process.env.TEST_DATABASE_URL ??
    process.env.DATABASE_URL ??
    'postgres://postgres:postgres@localhost:5434/postgres';

  const parsed = new URL(baseUrl);
  const maintenanceUrl = new URL(baseUrl);
  maintenanceUrl.pathname = '/postgres';

  const dbName = `wo_test_${Date.now()}_${randomBytes(4).toString('hex')}`;
  const adminSql = postgres(maintenanceUrl.toString(), { max: 1 });
  await adminSql.unsafe(`CREATE DATABASE "${dbName}"`);

  parsed.pathname = `/${dbName}`;
  const conn = createDb(parsed.toString());
  await runMigrations(conn.db);

  return {
    ...conn,
    dbName,
    cleanup: async () => {
      await conn.close();
      await adminSql.unsafe(
        `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '${dbName}'`
      );
      await adminSql.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
      await adminSql.end({ timeout: 5 });
    },
  };
}
