import dns from 'node:dns';
try {
  dns.setDefaultResultOrder('ipv4first');
} catch {}

import type { Server } from 'node:http';
import { createServer } from 'node:http';

import { app } from './app';
import type { DatabaseConnectionStatus } from './config/db';
import { connectDatabase, disconnectDatabase } from './config/db';
import { env } from './config/env';
import { initializeMessagesSocket } from './modules/messages/messages.index';
import { emailService } from './services/email/email.service';
import { scheduleOtpCleanup, stopOtpCleanup } from './jobs/otpCleanup.job';

let server: Server | null = null;

async function bootstrap(): Promise<void> {
  let dbStatus: DatabaseConnectionStatus = { mongoConnected: false, postgresConnected: false };
  let lastError: any = null;

  try {
    dbStatus = await connectDatabase();
  } catch (err) {
    lastError = err;
  }

  // Still verify email silently (needed for service initialization)
  try {
    await emailService.verifyConnection();
  } catch (err) {
    if (!lastError) lastError = err;
  }

  const httpServer = createServer(app);
  initializeMessagesSocket(httpServer);

  server = httpServer.listen(env.port, () => {
    console.log(`Server2 running on port: ${env.port}`);
    console.log(`MONGO_DB connected: ${dbStatus.mongoConnected ? 'Yes' : 'No'}`);
    console.log(`POSTGRE_DB connected: ${dbStatus.postgresConnected ? 'Yes' : 'No'}`);
    console.log(`any error: ${lastError ? 'yes' : 'no'}`);
    if (lastError) {
      console.log(`error message: ${lastError.message || lastError}`);
      console.error('Full error details:', lastError);
    }
    // Start OTP expiry cleanup job after DB connections are confirmed
    scheduleOtpCleanup();
  });
}

async function shutdown(signal: string): Promise<void> {
  if (server) {
    await new Promise<void>((resolve, reject) => {
      server?.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });
  }

  await disconnectDatabase();
  stopOtpCleanup();
}

process.on('SIGINT', () => {
  void shutdown('SIGINT').finally(() => {
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  void shutdown('SIGTERM').finally(() => {
    process.exit(0);
  });
});

void bootstrap().catch((err) => {
  console.log("any error: yes");
  console.log(`error message: ${err?.message || err}`);
  console.error('Full error details:', err);
  process.exit(1);
});
