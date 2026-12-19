import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';

async function startServer() {
  try {
    console.log('[SERVER] Starting backend...');
    await connectDatabase();

    const app = createApp();
    const server = app.listen(env.port, '0.0.0.0', () => {
      console.log(`[SERVER] Listening on port: ${env.port}.`);
      console.log(
        `[SERVER] Environment: ${env.nodeEnv} | Allowed origins: ${env.frontendUrls.join(', ')}`
      );
    });

    const shutdown = async (signal: string) => {
      console.log(`\n[SERVER] ${signal} received, shutting down gracefully...`);
      server.close(async () => {
        await disconnectDatabase();
        console.log('[SERVER] Closed cleanly.');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[SERVER] Startup failed:', err);
    process.exit(1);
  }
}

startServer();
