import dns from 'node:dns';
dns.setDefaultResultOrder('ipv4first');

import app from './app.js';
import http from 'http';
import { env, validateEnv } from './config/env.js';
import { testPostgresConnection } from './config/postgres.js';
import { connectMongo } from './config/mongo.js';
import { initializeSchema } from './database/initSchema.js';
import { initializeCommunicationSocket } from './modules/communication/communication.socket.js';

const bootstrap = async () => {
  validateEnv();
  await testPostgresConnection();
  await connectMongo();
  await initializeSchema();

  const httpServer = http.createServer(app);
  await initializeCommunicationSocket(httpServer);

  httpServer.listen(env.port, () => {
    console.log(`Seller backend running on http://localhost:${env.port}`);
  });
};

bootstrap().catch((error) => {
  console.error('Failed to start server:', error.message);
  process.exit(1);
});
