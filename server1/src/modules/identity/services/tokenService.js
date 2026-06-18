import jwt from 'jsonwebtoken';
import { authConfig } from '../../../config/auth.config.js';

export class TokenService {
  signAccessToken(payload) {
    return jwt.sign(payload, authConfig.jwt.secret, { expiresIn: authConfig.jwt.expiresIn });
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
    return jwt.verify(token, authConfig.jwt.secret);
  }
}
