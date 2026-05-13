import { Router } from 'express';

import { meController, publicLoginController } from './auth.controller';
import { requireAuth } from '../../middlewares/auth.middleware';

export const authRouter = Router();

authRouter.post('/login', publicLoginController);
authRouter.get('/me', requireAuth, meController);
