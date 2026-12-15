import { closeDb, getDb, verifyReferenceData } from '@wo/db';
import { buildApp } from '#app';

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '0.0.0.0';

const db = getDb();
try {
  await verifyReferenceData(db);
} catch (err) {
  console.error('Refusing to start server due to missing or invalid reference data:', err);
  await closeDb();
  process.exit(1);
}

const app = await buildApp({ db });

let shuttingDown = false;
const shutdown = async (signal: string) => {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  app.log.info({ signal }, 'Shutting down server');
  try {
    await app.close();
    await closeDb();
    process.exit(0);
  } catch (err) {
    app.log.error({ err }, 'Error during graceful shutdown');
    process.exit(1);
  }
};

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

try {
  await app.listen({ port, host });
} catch (err) {
  app.log.error({ err }, 'Failed to start server');
  await closeDb();
  process.exit(1);
}
