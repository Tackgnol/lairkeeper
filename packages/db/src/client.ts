import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '#schema';

export type Database = PostgresJsDatabase<typeof schema>;
export type DbTransaction = Parameters<Parameters<Database['transaction']>[0]>[0];
export type DbClient = Database | DbTransaction;

export interface DatabaseConnection {
  sql: postgres.Sql;
  db: Database;
  close: () => Promise<void>;
}

/** Create a postgres.js connection pool and typed Drizzle database instance. */
export function createDb(url?: string): DatabaseConnection {
  const connectionString =
    url ?? process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5434/lairkeeper';
  const sql = postgres(connectionString, { max: 10 });
  const db = drizzle(sql, { schema });
  return {
    sql,
    db,
    close: async () => {
      await sql.end({ timeout: 5 });
    },
  };
}

let sharedConnection: DatabaseConnection | null = null;

/** Return the process-wide shared Drizzle database connection. */
export function getDb(): Database {
  if (!sharedConnection) {
    sharedConnection = createDb();
  }
  return sharedConnection.db;
}

/** Close the shared database connection pool during graceful shutdown. */
export async function closeDb(): Promise<void> {
  if (sharedConnection) {
    await sharedConnection.close();
    sharedConnection = null;
  }
}
