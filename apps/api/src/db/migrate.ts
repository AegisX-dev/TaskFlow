import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db, pool } from './index.js';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function getMigrationsFolder(): string {
  const candidates = [
    resolve(__dirname, './migrations'),
    resolve(__dirname, '../../src/db/migrations'),
    resolve(process.cwd(), 'apps/api/src/db/migrations'),
    resolve(process.cwd(), 'src/db/migrations'),
    resolve('/app/apps/api/src/db/migrations'),
  ];

  for (const candidate of candidates) {
    if (existsSync(resolve(candidate, 'meta/_journal.json'))) {
      return candidate;
    }
  }

  return resolve(__dirname, './migrations');
}

export async function runMigrations() {
  console.log('⏳ Running database migrations...');
  try {
    const migrationsFolder = getMigrationsFolder();
    console.log(`📁 Using migrations path: ${migrationsFolder}`);
    await migrate(db, { migrationsFolder });

    // Setup PostgreSQL Full-Text Search Trigger for Tasks
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE OR REPLACE FUNCTION tasks_search_vector_update() RETURNS trigger AS $$
        BEGIN
          NEW.search_vector :=
            setweight(to_tsvector('pg_catalog.english', coalesce(NEW.title, '')), 'A') ||
            setweight(to_tsvector('pg_catalog.english', coalesce(NEW.description, '')), 'B');
          RETURN NEW;
        END
        $$ LANGUAGE plpgsql;

        DROP TRIGGER IF EXISTS tasks_search_vector_trigger ON tasks;
        CREATE TRIGGER tasks_search_vector_trigger BEFORE INSERT OR UPDATE
        ON tasks FOR EACH ROW EXECUTE FUNCTION tasks_search_vector_update();
      `);
      console.log('✅ PostgreSQL Full-Text Search triggers verified');
    } finally {
      client.release();
    }

    console.log('✅ Database migrations applied successfully');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
}

// Allow standalone execution via `pnpm run db:migrate`
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runMigrations()
    .then(async () => {
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error(err);
      await pool.end();
      process.exit(1);
    });
}
