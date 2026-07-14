import dns from 'node:dns';
dns.setDefaultResultOrder('ipv4first');

import type { Server } from 'node:http';
import { createServer } from 'node:http';

import { app } from './app';
import type { DatabaseConnectionStatus } from './config/db';
import { connectDatabase, disconnectDatabase } from './config/db';
import { env } from './config/env';
import { initializeMessagesSocket } from './modules/messages/messages.index';
import { emailService } from './services/email/email.service';

let server: Server | null = null;

async function bootstrap(): Promise<void> {
  let dbStatus: DatabaseConnectionStatus = { mongoConnected: false, postgresConnected: false };

  try {
    dbStatus = await connectDatabase();
  } catch {}

  // Still verify email silently (needed for service initialization)
  try {
    await emailService.verifyConnection();
  } catch {}

  const httpServer = createServer(app);
  initializeMessagesSocket(httpServer);

  server = httpServer.listen(env.port, () => {
    console.log(`Server2 running on port: ${env.port}`);
    console.log(`MONGO_DB connected: ${dbStatus.mongoConnected ? 'Yes' : 'No'}`);
    console.log(`POSTGRE_DB connected: ${dbStatus.postgresConnected ? 'Yes' : 'No'}`);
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

void bootstrap().catch(() => {
  process.exit(1);
});
