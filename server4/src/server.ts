
import { env } from './config/env';
import express from 'express';
import cors, { type CorsOptions } from 'cors';
import helmet from 'helmet';
import { connectMongoDB, connectWorkforceMongoDB, connectSellerMongoDB } from './database/mongodb';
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
  res.status(200).json({ status: 'ok', message: 'Admin Server is running' });
});

const startServer = async () => {
  await connectMongoDB();
  await connectWorkforceMongoDB();
  await connectSellerMongoDB();
  
  app.listen(PORT, () => {
    console.log(`🚀 Admin Server started on port ${PORT}`);
  });
};

startServer();

