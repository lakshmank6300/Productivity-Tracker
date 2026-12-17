import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';

async function startServer() {
  try {
    await connectDatabase();

    const app = createApp();
    const server = app.listen(env.port, () => {
      console.log(
        `[Server] Running on http://localhost:${env.port} (${env.nodeEnv})`
      );
    });

    const shutdown = async (signal: string) => {
      console.log(`\n[Server] ${signal} received, shutting down gracefully...`);
      server.close(async () => {
        await disconnectDatabase();
        console.log('[Server] Closed cleanly');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[Server] Startup failed:', err);
    process.exit(1);
  }
}

startServer();
