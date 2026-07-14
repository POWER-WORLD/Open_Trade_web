import type { Server } from 'node:http';
import { createServer } from 'node:http';

import { app } from './app';
import { env } from './config/env';
import { pool } from './db/pool';
import { connectMongoDB } from './database/mongodb';
import mongoose from 'mongoose';

let server: Server | null = null;

async function bootstrap(): Promise<void> {
  let mongoConnected = false;
  let postgresConnected = false;

  try {
    await connectMongoDB();
    mongoConnected = true;
  } catch {}

  try {
    await pool.query('SELECT 1');
    postgresConnected = true;
  } catch {}

  server = createServer(app).listen(env.port, () => {
    console.log(`Server3 running on port: ${env.port}`);
    console.log(`MONGO_DB connected: ${mongoConnected ? 'Yes' : 'No'}`);
    console.log(`POSTGRE_DB connected: ${postgresConnected ? 'Yes' : 'No'}`);
  });
}

async function shutdown(signal: string): Promise<void> {
  if (server) {
    await new Promise<void>((resolve) => {
      server?.close(() => resolve());
    });
  }

  await pool.end();
  try {
    await mongoose.disconnect();
  } catch {}
}

process.on('SIGINT', () => {
  void shutdown('SIGINT').finally(() => process.exit(0));
});

process.on('SIGTERM', () => {
  void shutdown('SIGTERM').finally(() => process.exit(0));
});

void bootstrap().catch(() => {
  process.exit(1);
});
