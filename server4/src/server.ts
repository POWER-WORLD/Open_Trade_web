
import { env } from './config/env';
import express from 'express';
import cors, { type CorsOptions } from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { connectMongoDB, connectWorkforceMongoDB, connectSellerMongoDB } from './database/mongodb';
import prisma from './database/prisma';
import adminRoutes from './routes/adminRoutes';
import workforceRoutes from './routes/workforceRoutes';
import healthRoutes from './routes/healthRoutes';


const app = express();
const PORT = env.PORT;

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet());

const allowedOrigins = (env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o: string) => o.trim())
  .filter(Boolean);

const corsConfig: CorsOptions =
  allowedOrigins.length === 0 || allowedOrigins.includes('*')
    ? {}
    : {
      origin: (origin, callback) => {
        // Allow non-browser requests (server-to-server, curl, mobile)
        if (!origin) return callback(null, true);

        if (allowedOrigins.includes(origin)) return callback(null, true);

        // In non-production, allow any localhost origin
        if (
          env.NODE_ENV !== 'production' &&
          /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
        ) {
          return callback(null, true);
        }

        return callback(new Error('CORS not allowed'));
      },
      credentials: true,
    };

app.use(cors(corsConfig));
app.use(express.json());

// routes to check health
app.get('/', (_req, res) => {
  res.status(200).json({
    status: 'online',
    service: 'openedtrade-admin-backend',
    version: '1.0.0',
    env: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'openedtrade-admin-backend',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', healthRoutes);

app.use('/admin', adminRoutes);
app.use('/admin', workforceRoutes);


const startServer = async () => {
  let mongoConnected = false;
  let postgresConnected = false;
  let lastError: any = null;

  try {
    await connectMongoDB();
    await connectWorkforceMongoDB();
    await connectSellerMongoDB();
    mongoConnected = true;
  } catch (err) {
    lastError = err;
  }

  try {
    await prisma.$connect();
    postgresConnected = true;
  } catch (err) {
    if (!lastError) lastError = err;
  }

  app.listen(PORT, () => {
    console.log(`Server4 running on port: ${PORT}`);
    console.log(`MONGO_DB connected: ${mongoConnected ? 'Yes' : 'No'}`);
    console.log(`POSTGRE_DB connected: ${postgresConnected ? 'Yes' : 'No'}`);
    console.log(`any error: ${lastError ? 'yes' : 'no'}`);
    if (lastError) {
      console.log(`error message: ${lastError.message || lastError}`);
      console.error('Full error details:', lastError);
    }
  });
};

startServer().catch((err) => {
  console.log("any error: yes");
  console.log(`error message: ${err?.message || err}`);
  console.error('Full error details:', err);
  process.exit(1);
});

export { app };
export default app;
