/**
 * Starts an embedded PostgreSQL instance when Docker is unavailable.
 * Persist data under packages/database/.pg-data
 *
 * Usage: npx tsx scripts/start-pg.ts
 * Keep this process running while developing.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const EmbeddedPostgres = require('embedded-postgres').default ?? require('embedded-postgres');

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const dataDir = join(root, '.pg-data');
const readyFile = join(root, '.pg-ready');
const port = Number(process.env.PG_PORT || 5432);
const databaseUrl =
  process.env.DATABASE_URL ||
  `postgresql://sumesh:sumesh_dev_password@127.0.0.1:${port}/sumesh_erp?schema=public`;

async function main() {
  mkdirSync(dataDir, { recursive: true });

  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: 'sumesh',
    password: 'sumesh_dev_password',
    port,
    persistent: true,
  });

  console.log('[db] Initialising embedded PostgreSQL…');
  try {
    await pg.initialise();
  } catch (err) {
    console.log('[db] Already initialised (or init skipped):', (err as Error).message);
  }

  console.log('[db] Starting embedded PostgreSQL…');
  await pg.start();

  try {
    await pg.createDatabase('sumesh_erp');
    console.log('[db] Created database sumesh_erp');
  } catch {
    console.log('[db] Database sumesh_erp already exists');
  }

  writeFileSync(
    readyFile,
    JSON.stringify({ port, startedAt: new Date().toISOString() }, null, 2),
  );

  console.log(`[db] Embedded PostgreSQL listening on port ${port}`);
  console.log(`[db] DATABASE_URL=${databaseUrl}`);
  console.log('[db] Keep this process running.');

  const shutdown = async () => {
    console.log('[db] Stopping…');
    try {
      await pg.stop();
    } catch {
      /* ignore */
    }
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await new Promise(() => undefined);
}

main().catch((err) => {
  console.error('[db] Failed to start embedded PostgreSQL:', err);
  process.exit(1);
});
