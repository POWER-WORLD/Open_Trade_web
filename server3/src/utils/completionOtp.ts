import crypto from 'node:crypto';
import { env } from '../config/env';

const OTP_DEFAULT_TTL_MINUTES = 30;
const OTP_MAX_ATTEMPTS = 5;

export interface GeneratedTempPassword {
  plain: string;
  hash: string;
}

export interface CompletionOtpRecord {
  otp: string;
  hash: string;
  salt: string;
  sentAt: string;
  expiresAt: string;
}

export interface CompletionOtpStatus {
  required: boolean;
  dispatched: boolean;
  sentAt: string | null;
  expiresAt: string | null;
  verified: boolean;
  verifiedAt: string | null;
  attemptsRemaining: number;
}

export function generateSecureTempPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '@#$!';
  const all = upper + lower + digits;

  const chars: string[] = [
    upper[crypto.randomInt(0, upper.length)],
    lower[crypto.randomInt(0, lower.length)],
    digits[crypto.randomInt(0, digits.length)],
    symbols[crypto.randomInt(0, symbols.length)],
  ];

  for (let i = 0; i < 6; i += 1) {
    chars.push(all[crypto.randomInt(0, all.length)]);
  }

  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return `OT-${chars.join('')}`;
}

function hashOtpWithSalt(assignmentId: string, otp: string, salt: string): string {
  return crypto
    .createHmac('sha256', `${env.jwtSecret}:completion-otp:${assignmentId}`)
    .update(`${salt}:${otp}`)
    .digest('hex');
}

export function generateCompletionOtp(
  assignmentId: string,
  ttlMinutes: number = OTP_DEFAULT_TTL_MINUTES,
): CompletionOtpRecord {
  const otp = String(crypto.randomInt(100000, 1000000));
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashOtpWithSalt(assignmentId, otp, salt);
  const now = Date.now();
  return {
    otp,
    hash,
    salt,
    sentAt: new Date(now).toISOString(),
    expiresAt: new Date(now + ttlMinutes * 60_000).toISOString(),
  };
}

export function verifyCompletionOtp(
  assignmentId: string,
  providedOtp: unknown,
  doc: Record<string, any>,
): { valid: boolean; code?: string; message?: string } {
  const otp = String(providedOtp ?? '').trim();
  if (!otp) {
    return { valid: false, code: 'OTP_REQUIRED', message: 'Buyer completion OTP is required.' };
  }

  const attempts = Number(doc.completion_otp_attempts ?? 0);
  if (attempts >= OTP_MAX_ATTEMPTS) {
    return {
      valid: false,
      code: 'OTP_MAX_ATTEMPTS',
      message: 'Maximum OTP verification attempts exceeded. Please request a fresh OTP.',
    };
  }

  const storedHash = String(doc.completion_otp_hash || '').trim();
  const storedSalt = String(doc.completion_otp_salt || '').trim();

  if (!storedHash || !storedSalt) {
    // Legacy fallback only if an older pre-migration assignment stored plaintext OTP
    const legacyOtp = String(doc.delivery_otp || doc.service_otp || '').trim();
    if (legacyOtp) {
      const a = Buffer.from(otp, 'utf8');
      const b = Buffer.from(legacyOtp, 'utf8');
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        return { valid: true };
      }
      return { valid: false, code: 'INVALID_OTP', message: 'Invalid completion OTP.' };
    }
    return {
      valid: false,
      code: 'OTP_NOT_DISPATCHED',
      message: 'Completion OTP has not been dispatched yet. Request OTP first.',
    };
  }

  if (doc.completion_otp_expires_at) {
    const expiresMs = new Date(doc.completion_otp_expires_at).getTime();
    if (Number.isFinite(expiresMs) && Date.now() > expiresMs) {
      return {
        valid: false,
        code: 'OTP_EXPIRED',
        message: 'Completion OTP has expired. Please request a new OTP.',
      };
    }
  }

  const candidateHash = hashOtpWithSalt(assignmentId, otp, storedSalt);
  const a = Buffer.from(candidateHash, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, code: 'INVALID_OTP', message: 'Invalid completion OTP.' };
  }

  return { valid: true };
}

export function mapOtpStatus(doc: any): CompletionOtpStatus {
  const attempts = Number(doc?.completion_otp_attempts ?? 0);
  const verifiedAt = doc?.completion_otp_verified_at ? String(doc.completion_otp_verified_at) : null;
  const sentAt = doc?.completion_otp_sent_at ? String(doc.completion_otp_sent_at) : null;
  const expiresAt = doc?.completion_otp_expires_at ? String(doc.completion_otp_expires_at) : null;
  const dispatched = Boolean(doc?.completion_otp_hash || sentAt);
  const verified = Boolean(verifiedAt || doc?.completion_proof?.otp_confirmed);

  return {
    required: true,
    dispatched,
    sentAt,
    expiresAt,
    verified,
    verifiedAt,
    attemptsRemaining: Math.max(0, OTP_MAX_ATTEMPTS - attempts),
  };
}
