import cors, { type CorsOptions } from 'cors';
import express, { type Request, type Response } from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';
import healthRoutes from './routes/healthRoutes';
import { connectMongoDB } from './database/mongodb';
import mongoose from 'mongoose';
import { authRouter } from './modules/auth/auth.routes';
import { applicationRouter } from './modules/applications/application.routes';
import { deliveryRouter } from './modules/delivery/delivery.routes';
import { serviceExecutorRouter } from './modules/serviceExecutor/serviceExecutor.routes';
import { workforceInternalRouter } from './routes/workforceInternalRoutes';


const app = express();

const corsConfig: CorsOptions = env.corsOrigins.length === 0 || env.corsOrigins.includes('*')
  ? {}
  : {
      origin: env.corsOrigins,
      credentials: true,
    };

app.disable('x-powered-by');
app.use(helmet());
app.use(cors(corsConfig));
app.use(express.json({ limit: '10kb' }));


// routes to check health
app.get('/', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'online',
    service: 'openedtrade-delivery-backend',
    version: '1.0.0',
    env: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    service: 'openedtrade-delivery-backend',
    timestamp: new Date().toISOString(),
  });
});

app.use(async (_req, _res, next) => {
  if (mongoose.connection.readyState !== 1) {
    try {
      await connectMongoDB();
    } catch {}
  }
  next();
});

app.use('/api', healthRoutes);


app.use('/api/auth', authRouter);
app.use('/api/applications', applicationRouter);
app.use('/api/delivery', deliveryRouter);
app.use('/api/executor', serviceExecutorRouter);
app.use('/api/internal/workforce', workforceInternalRouter);


app.use(notFoundHandler);
app.use(errorHandler);

export { app };
export default app;

