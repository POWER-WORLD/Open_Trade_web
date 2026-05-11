import cors, { type CorsOptions } from 'cors';
import express, { type Request, type Response } from 'express';
import helmet from 'helmet';
import pinoHttp from 'pino-http';

import { env } from './config/env';
import { logger } from './config/logger';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';
import { authRouter } from './modules/auth/auth.routes';
import { deliveryRouter } from './modules/delivery/delivery.routes';
import { operatorRouter } from './modules/operator/operator.routes';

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
app.use(
  pinoHttp({
    logger,
  }),
);

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'server3 is running.',
    data: { status: 'ok' },
    error: null,
  });
});

app.use('/api/operator', authRouter);
app.use('/api/delivery', deliveryRouter);
app.use('/api/operator', operatorRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export { app };
