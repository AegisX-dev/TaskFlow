import { startEmailWorker } from './worker.js';

async function main() {
  const worker = startEmailWorker();

  const shutdown = async (signal: string) => {
    console.log(`\n🛑 Received ${signal}, closing worker gracefully...`);
    try {
      await worker.close();
      console.log('✅ Worker closed gracefully.');
      process.exit(0);
    } catch (error) {
      console.error('Error during worker shutdown:', error);
      process.exit(1);
    }
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('Worker failed to start:', err);
  process.exit(1);
});
