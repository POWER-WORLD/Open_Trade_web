import jwt, { type JwtPayload, type Secret, type SignOptions } from 'jsonwebtoken';

import { env } from '../config/env';

export type AccessTokenPayload = {
  sub: string;
  buyer_id: string;
  user_id: string;
  type: 'access';
};

export type RefreshTokenPayload = {
  sub: string;
  buyer_id: string;
  user_id: string;
  type: 'refresh';
};

function signToken(
  payload: AccessTokenPayload | RefreshTokenPayload,
  secret: Secret,
  expiresIn: SignOptions['expiresIn'],
): string {
  const options: SignOptions = {
    issuer: 'server2-auth',
    audience: 'buyer2',
  };

  if (expiresIn !== undefined) {
    options.expiresIn = expiresIn;
  }

  return jwt.sign(payload, secret, options);
}

export function signAccessToken(payload: Omit<AccessTokenPayload, 'type'>): string {
  return signToken(
    { ...payload, type: 'access' },
    env.jwtSecret,
    env.jwtExpiresIn as SignOptions['expiresIn'],
  );
}

export function signRefreshToken(payload: Omit<RefreshTokenPayload, 'type'>): string {
  return signToken(
    { ...payload, type: 'refresh' },
    env.jwtRefreshSecret,
    env.jwtRefreshExpiresIn as SignOptions['expiresIn'],
  );
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.jwtSecret) as AccessTokenPayload;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, env.jwtRefreshSecret) as RefreshTokenPayload;
}

export function decodeToken(token: string): JwtPayload | null {
  const decoded = jwt.decode(token);
  if (!decoded || typeof decoded === 'string') {
    return null;
  }

  return decoded;
}
