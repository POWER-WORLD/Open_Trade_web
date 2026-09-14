
import { env } from './config/env';
import express from 'express';
import cors, { type CorsOptions } from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { connectMongoDB, connectWorkforceMongoDB, connectSellerMongoDB } from './database/mongodb';
import prisma from './database/prisma';
import adminRoutes from './routes/adminRoutes';
import workforceRoutes from './routes/workforceRoutes';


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

app.use('/admin', adminRoutes);
app.use('/admin', workforceRoutes);

app.get('/', (_req, res) => {
  res.status(200).json({ success: true, message: 'Admin server is running.' });
});

app.get('/health', (_req, res) => {
  const mongoState = mongoose.connection.readyState;
  const mongoStateMap: Record<number, string> = {
    0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting',
  };
  const mongoOk = mongoState === 1;

  const health = {
    status: mongoOk ? 'healthy' : 'degraded',
    service: 'server4-admin',
    timestamp: new Date().toISOString(),
    uptime_seconds: Math.floor(process.uptime()),
    databases: {
      admin_mongodb: {
        status: mongoStateMap[mongoState] ?? 'unknown',
        healthy: mongoOk,
        cluster: 'opentrade-admin',
        database: 'opentrade_admin_db',
      },
      // server4 also reads from these clusters via secondary connections
      workforce_mongodb: { status: 'secondary_connection', cluster: 'opentrade-workforce' },
      seller_mongodb: { status: 'secondary_connection', cluster: 'opentrade-seller' },
      buyer_neon_postgres: { status: 'prisma_pool', note: 'read-access via Prisma' },
      delivery_neon_postgres: { status: 'prisma_pool', note: 'read-access via Prisma' },
      seller_neon_postgres: { status: 'prisma_pool', note: 'read-access via Prisma' },
    },
    memory_mb: {
      rss: Math.round(process.memoryUsage().rss / 1024 / 1024),
      heap_used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
    },
  };

  const httpStatus = mongoOk ? 200 : 503;
  res.status(httpStatus).json(health);
});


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
