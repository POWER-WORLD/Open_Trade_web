import type { Server } from 'node:http';
import { createServer } from 'node:http';

import { app } from './app';
import { env } from './config/env';
import { pool, query } from './db/pool';
import { connectMongoDB } from './database/mongodb';
import mongoose from 'mongoose';

let server: Server | null = null;

async function bootstrap(): Promise<void> {
  let mongoConnected = false;
  let postgresConnected = false;
  let lastError: any = null;

  try {
    await connectMongoDB();
    mongoConnected = true;
  } catch (err) {
    lastError = err;
  }

  try {
    const res = await query('SELECT 1');
    postgresConnected = Array.isArray(res) && res.length > 0;
  } catch (err) {
    if (!lastError) lastError = err;
  }

  server = createServer(app).listen(env.port, () => {
    console.log(`Server3 running on port: ${env.port}`);
    console.log(`MONGO_DB connected: ${mongoConnected ? 'Yes' : 'No'}`);
    console.log(`POSTGRE_DB connected: ${postgresConnected ? 'Yes' : 'No'}`);
    console.log(`any error: ${lastError ? 'yes' : 'no'}`);
    if (lastError) {
      console.log(`error message: ${lastError.message || lastError}`);
      console.error('Full error details:', lastError);
    }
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
  } catch { }
}

process.on('SIGINT', () => {
  void shutdown('SIGINT').finally(() => process.exit(0));
});

process.on('SIGTERM', () => {
  void shutdown('SIGTERM').finally(() => process.exit(0));
});

void bootstrap().catch((err) => {
  console.log("any error: yes");
  console.log(`error message: ${err?.message || err}`);
  console.error('Full error details:', err);
  process.exit(1);
});
