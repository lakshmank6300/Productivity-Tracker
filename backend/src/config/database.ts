import mongoose from 'mongoose';
import { env } from './env.js';

export function getDatabaseStatus(): {
  connected: boolean;
  state: 'connected' | 'connecting' | 'disconnecting' | 'disconnected';
} {
  switch (mongoose.connection.readyState) {
    case 1:
      return { connected: true, state: 'connected' };
    case 2:
      return { connected: false, state: 'connecting' };
    case 3:
      return { connected: false, state: 'disconnecting' };
    default:
      return { connected: false, state: 'disconnected' };
  }
}

export async function connectDatabase(): Promise<void> {
  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () => {
    console.log('[DATABASE] MongoDB connected successfully.');
  });

  mongoose.connection.on('error', (err) => {
    console.error('[DATABASE] MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[DATABASE] MongoDB disconnected.');
  });

  console.log('[DATABASE] Connecting to MongoDB...');
  await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: 8000,
  });
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
