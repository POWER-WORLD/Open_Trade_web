import dns from 'node:dns';
dns.setDefaultResultOrder('ipv4first');

import type { Server } from 'node:http';
import { createServer } from 'node:http';

import { app } from './app';
import type { DatabaseConnectionStatus } from './config/db';
import { connectDatabase, disconnectDatabase } from './config/db';
import { env } from './config/env';
import { logger } from './config/logger';
import { initializeMessagesSocket } from './modules/messages/messages.index';
import { marketplaceService } from './modules/marketplace/marketplace.service';
import { emailService } from './services/email/email.service';

let server: Server | null = null;

function printStartupSummary(dbStatus: DatabaseConnectionStatus, emailStatus: boolean, apiWorking: boolean): void {
  const allDatabasesConnected = dbStatus.mongoConnected && dbStatus.postgresConnected;
  const overallState = allDatabasesConnected && apiWorking && emailStatus ? 'OK' : 'DEGRADED';

  const summaryLines = [
    `server is running : http://localhost:${env.port},`,
    `MONGO_DB connected: ${dbStatus.mongoConnected ? 'Yes' : 'No'},`,
    `POSTGRE_DB connected: ${dbStatus.postgresConnected ? 'Yes' : 'No'},`,
    `SMTP connected: ${emailStatus ? 'Yes' : 'No'},`,
    `APIs working: ${apiWorking ? 'Yes' : 'No'},`,
    `Overall backend state: ${overallState}`,
  ];

  console.log(summaryLines.join('\n'));
}

async function isApiHealthy(): Promise<boolean> {
  try {
    const response = await fetch(`http://localhost:${env.port}/health`, {
      headers: {
        'x-startup-check': '1',
      },
    });

    if (!response.ok) {
      return false;
    }

    const payload = (await response.json()) as { data?: { status?: string } };
    return payload.data?.status === 'ok';
  } catch {
    return false;
  }
}

async function bootstrap(): Promise<void> {
  const dbStatus = await connectDatabase();
  const emailConnected = await emailService.verifyConnection();

  const httpServer = createServer(app);
  initializeMessagesSocket(httpServer);

  server = httpServer.listen(env.port, () => {
    void isApiHealthy().then((apiWorking) => {
      printStartupSummary(dbStatus, emailConnected, apiWorking);
    });

    // Trigger non-blocking initial catalog sync from seller backend
    marketplaceService.rebuildAllMarketplace().catch((err) => {
      logger.warn({ err: err.message }, 'Initial marketplace catalog sync encountered an issue (seller backend may be starting up)');
    });
  });
}

async function shutdown(signal: string): Promise<void> {
  logger.info(`${signal} received. Starting graceful shutdown.`);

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
  logger.info('Shutdown completed.');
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

void bootstrap().catch((error: unknown) => {
  logger.error({ err: error }, 'Failed to start server2');
  process.exit(1);
});
