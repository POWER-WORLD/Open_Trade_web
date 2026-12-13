import { Router } from 'express';

import { meController, publicLoginController, updateInitialPasswordController } from './auth.controller';
import { ensureMongoConnected } from '../../database/mongodb';
import { requireAuth } from '../../middlewares/auth.middleware';

export const authRouter = Router();

authRouter.post('/login', ensureMongoConnected, publicLoginController);
authRouter.post('/update-password', ensureMongoConnected, updateInitialPasswordController);
authRouter.post('/change-password', ensureMongoConnected, updateInitialPasswordController);
authRouter.get('/me', ensureMongoConnected, requireAuth, meController);
