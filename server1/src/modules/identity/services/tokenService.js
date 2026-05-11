import jwt from 'jsonwebtoken';
import { env } from '../../../config/env.js';

export class TokenService {
  signAccessToken(payload) {
    return jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
  }

  verifyAccessToken(token) {
    return jwt.verify(token, env.jwtSecret);
  }
}
