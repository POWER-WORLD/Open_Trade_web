import { Router } from 'express';

import { meController, publicLoginController, updateInitialPasswordController } from './auth.controller';
import { requireAuth } from '../../middlewares/auth.middleware';

export const authRouter = Router();

authRouter.post('/login', publicLoginController);
authRouter.post('/update-password', updateInitialPasswordController);
authRouter.post('/change-password', updateInitialPasswordController);
authRouter.get('/me', requireAuth, meController);
