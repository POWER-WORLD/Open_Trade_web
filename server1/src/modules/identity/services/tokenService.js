import jwt from 'jsonwebtoken';
import { env } from '../../../config/env.js';

export class TokenService {
  signAccessToken(payload) {
    return jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
  }

  getAccessTokenExpiresAt(token) {
    const decoded = jwt.decode(token);
    if (!decoded || typeof decoded !== 'object') {
      return null;
    }

    const expiresAt = Number(decoded.exp);
    if (!Number.isFinite(expiresAt)) {
      return null;
    }

    return expiresAt * 1000;
  }

  verifyAccessToken(token) {
    return jwt.verify(token, env.jwtSecret);
  }
}
