import dns from 'node:dns';
// dns.setDefaultResultOrder('ipv4first'); // Commented out to prevent database connection timeouts on IPv6-capable networks (e.g. Neon PostgreSQL)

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
  let lastError = null;

  try {
    await testPostgresConnection();
    postgresConnected = true;
  } catch (err) {
    lastError = err;
  }

  try {
    await connectMongo();
    mongoConnected = true;
  } catch (err) {
    if (!lastError) lastError = err;
  }

  try {
    await initializeSchema();
  } catch (err) {
    if (!lastError) lastError = err;
  }

  setDbConnectedState(mongoConnected && postgresConnected, true);

  const httpServer = http.createServer(app);
  await initializeCommunicationSocket(httpServer);

  httpServer.listen(env.port, () => {
    console.log(`Server1 running on port: ${env.port}`);
    console.log(`MONGO_DB connected: ${mongoConnected ? 'Yes' : 'No'}`);
    console.log(`POSTGRE_DB connected: ${postgresConnected ? 'Yes' : 'No'}`);
    console.log(`any error: ${lastError ? 'yes' : 'no'}`);
    if (lastError) {
      console.log(`error message: ${lastError.message || lastError}`);
      console.error('Full error details:', lastError);
    }
  });
};

bootstrap().catch((err) => {
  console.log("any error: yes");
  console.log(`error message: ${err?.message || err}`);
  console.error('Full error details:', err);
  process.exit(1);
});

process.on('unhandledRejection', () => { });

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});

