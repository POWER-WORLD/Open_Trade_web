import dns from 'node:dns';
dns.setDefaultResultOrder('ipv4first');

import app, { setDbConnectedState } from './app.js';
import http from 'http';
import { env } from './config/env.js';
import { testPostgresConnection } from './config/postgres.js';
import { connectMongo } from './config/mongo.js';
import { initializeSchema } from './database/initSchema.js';
import { initializeCommunicationSocket } from './modules/communication/communication.socket.js';

const bootstrap = async () => {
  let mongoConnected = false;
  let postgresConnected = false;

  try {
    await testPostgresConnection();
    postgresConnected = true;
  } catch {}

  try {
    await connectMongo();
    mongoConnected = true;
  } catch {}

  try {
    await initializeSchema();
  } catch {}

  setDbConnectedState(mongoConnected && postgresConnected, true);

  const httpServer = http.createServer(app);
  await initializeCommunicationSocket(httpServer);

  httpServer.listen(env.port, () => {
    console.log(`Server1 running on port: ${env.port}`);
    console.log(`MONGO_DB connected: ${mongoConnected ? 'Yes' : 'No'}`);
    console.log(`POSTGRE_DB connected: ${postgresConnected ? 'Yes' : 'No'}`);
  });
};

bootstrap().catch(() => {
  process.exit(1);
});

process.on('unhandledRejection', () => {});

process.on('uncaughtException', () => {
  process.exit(1);
});

