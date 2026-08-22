import { buildApp } from './app.js';
import { env } from './config/env.js';
import { closeDb } from './db/index.js';
import { closeRedis } from './config/redis.js';
import { runMigrations } from './db/migrate.js';

async function startServer() {
  const app = await buildApp();

  try {
    // Run migrations on start
    await runMigrations();

    await app.listen({
      port: env.PORT,
      host: env.HOST,
    });

    console.log(`🚀 TaskFlow API running at ${env.API_BASE_URL}`);
    console.log(`📚 Interactive OpenAPI Docs at ${env.API_BASE_URL}/docs`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }

  // Graceful shutdown handling
  const signals: NodeJS.Signals[] = ['SIGINT', 'SIGTERM'];
  for (const signal of signals) {
    process.on(signal, async () => {
      console.log(`\n🛑 Received ${signal}, gracefully shutting down...`);
      try {
        await app.close();
        await closeDb();
        await closeRedis();
        console.log('✅ Connections closed. Process terminating.');
        process.exit(0);
      } catch (error) {
        console.error('Error during shutdown:', error);
        process.exit(1);
      }
    });
  }
}

startServer();
