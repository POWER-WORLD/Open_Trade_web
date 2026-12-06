import crypto from 'node:crypto';
import { authConfig } from '../../../config/auth.config.js';
import { AppError } from '../../../shared/base/AppError.js';
import { cacheService } from '../../../utils/cacheService.js';

export const REGISTRATION_OTP_EXPIRY_MINUTES = 10;
const REGISTRATION_OTP_TTL_MS = REGISTRATION_OTP_EXPIRY_MINUTES * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const MAX_RESEND_COUNT = 10;
const MAX_MEMORY_ENTRIES = 2000;
const CLEANUP_INTERVAL_MS = 2 * 60 * 1000;
const LOCK_TTL_SECONDS = 30;
const REDIS_PREFIX = 'seller1:v1:pendingReg:';
const TOKEN_VERSION = 'v1';

const normalizeEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : '');
const normalizePhone = (phone) => (typeof phone === 'string' && phone.trim() ? phone.trim() : null);

const generateSecureOtp = () => String(crypto.randomInt(100000, 1000000));

const deriveAesKey = (secret) =>
  crypto.createHash('sha256').update(`${secret}:pending-registration-aes`).digest();

const deriveOtpHmacKey = (secret) =>
  crypto.createHash('sha256').update(`${secret}:pending-registration-otp`).digest();

const safeEqualHex = (expectedHex, actualHex) => {
  if (typeof expectedHex !== 'string' || typeof actualHex !== 'string') {
    return false;
  }
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const actualBuf = Buffer.from(actualHex, 'hex');
  if (expectedBuf.length === 0 || expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
};

export class PendingRegistrationService {
  constructor({
    secret = authConfig.jwt.secret,
    cache = cacheService,
    nowFn = () => Date.now()
  } = {}) {
    if (!secret) {
      throw new Error('PendingRegistrationService requires a non-empty secret');
    }
    this.aesKey = deriveAesKey(secret);
    this.otpHmacKey = deriveOtpHmacKey(secret);
    this.cache = cache;
    this.nowFn = nowFn;
    this.memoryStore = new Map();
    this.inFlightLocks = new Set();

    const cleanupTimer = setInterval(() => {
      this.pruneExpiredMemoryEntries();
    }, CLEANUP_INTERVAL_MS);
    if (typeof cleanupTimer.unref === 'function') {
      cleanupTimer.unref();
    }
  }

  hashOtp({ registrationId, otpVersion, identifier, otp }) {
    return crypto
      .createHmac('sha256', this.otpHmacKey)
      .update(`${registrationId}:${otpVersion}:${identifier}:${otp}`)
      .digest('hex');
  }

  encryptPendingToken(payload) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.aesKey, iv);
    const plaintext = Buffer.from(JSON.stringify(payload), 'utf8');
    const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return `${TOKEN_VERSION}.${iv.toString('base64url')}.${authTag.toString('base64url')}.${encrypted.toString('base64url')}`;
  }

  decryptPendingToken(token) {
    if (typeof token !== 'string' || !token.trim()) {
      return null;
    }

    const parts = token.trim().split('.');
    if (parts.length !== 4 || parts[0] !== TOKEN_VERSION) {
      return null;
    }

    try {
      const iv = Buffer.from(parts[1], 'base64url');
      const authTag = Buffer.from(parts[2], 'base64url');
      const ciphertext = Buffer.from(parts[3], 'base64url');
      if (iv.length !== 12 || authTag.length !== 16) {
        return null;
      }

      const decipher = crypto.createDecipheriv('aes-256-gcm', this.aesKey, iv);
      decipher.setAuthTag(authTag);
      const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
      const parsed = JSON.parse(decrypted);
      if (!parsed || typeof parsed !== 'object' || !parsed.registrationId) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  pruneExpiredMemoryEntries() {
    const now = this.nowFn();
    for (const [key, entry] of this.memoryStore.entries()) {
      if (!entry || entry.expiresAt <= now) {
        this.memoryStore.delete(key);
      }
    }
  }

  setMemoryEntry(key, value, expiresAt) {
    const now = this.nowFn();
    if (expiresAt <= now) {
      this.memoryStore.delete(key);
      return;
    }

    if (this.memoryStore.size >= MAX_MEMORY_ENTRIES) {
      this.pruneExpiredMemoryEntries();
      if (this.memoryStore.size >= MAX_MEMORY_ENTRIES) {
        const oldestKey = this.memoryStore.keys().next().value;
        if (oldestKey !== undefined) {
          this.memoryStore.delete(oldestKey);
        }
      }
    }

    this.memoryStore.delete(key);
    this.memoryStore.set(key, { value, expiresAt });
  }

  getMemoryEntry(key) {
    const entry = this.memoryStore.get(key);
    if (!entry) {
      return null;
    }
    if (entry.expiresAt <= this.nowFn()) {
      this.memoryStore.delete(key);
      return null;
    }
    return entry.value;
  }

  async getRedisClient() {
    if (!this.cache || typeof this.cache.ensureRedisClient !== 'function') {
      return null;
    }
    try {
      return await this.cache.ensureRedisClient();
    } catch {
      return null;
    }
  }

  async storeGet(key) {
    const fullKey = `${REDIS_PREFIX}${key}`;
    const redis = await this.getRedisClient();
    if (redis) {
      try {
        const raw = await redis.get(fullKey);
        return raw ? JSON.parse(raw) : null;
      } catch {
        // Fallback to in-memory ephemeral store on transient Redis read failure.
      }
    }
    return this.getMemoryEntry(fullKey);
  }

  async storeSet(key, value, expiresAt) {
    const fullKey = `${REDIS_PREFIX}${key}`;
    const ttlSeconds = Math.max(1, Math.ceil((expiresAt - this.nowFn()) / 1000));
    const redis = await this.getRedisClient();
    if (redis) {
      try {
        await redis.set(fullKey, JSON.stringify(value), { EX: ttlSeconds });
        return;
      } catch {
        // Fallback to in-memory ephemeral store on transient Redis write failure.
      }
    }
    this.setMemoryEntry(fullKey, value, expiresAt);
  }

  async storeDelete(key) {
    const fullKey = `${REDIS_PREFIX}${key}`;
    this.memoryStore.delete(fullKey);
    const redis = await this.getRedisClient();
    if (redis) {
      try {
        await redis.del(fullKey);
      } catch {
        // Ignore Redis cleanup failures.
      }
    }
  }

  async persistRecord(record) {
    const tasks = [
      this.storeSet(`id:${record.registrationId}`, record, record.expiresAt)
    ];

    const email = normalizeEmail(record.registrationData?.seller_email);
    const phone = normalizePhone(record.registrationData?.seller_phone_number);

    if (email) {
      tasks.push(this.storeSet(`email:${email}`, { registrationId: record.registrationId }, record.expiresAt));
    }
    if (phone) {
      tasks.push(this.storeSet(`phone:${phone}`, { registrationId: record.registrationId }, record.expiresAt));
    }

    await Promise.all(tasks);
  }

  async clearRecord(record, { markConsumed = false } = {}) {
    if (!record) return;

    const email = normalizeEmail(record.registrationData?.seller_email);
    const phone = normalizePhone(record.registrationData?.seller_phone_number);
    const tasks = [this.storeDelete(`id:${record.registrationId}`)];

    if (email) {
      const currentEmailPtr = await this.storeGet(`email:${email}`);
      if (!currentEmailPtr || currentEmailPtr.registrationId === record.registrationId) {
        tasks.push(this.storeDelete(`email:${email}`));
      }
    }

    if (phone) {
      const currentPhonePtr = await this.storeGet(`phone:${phone}`);
      if (!currentPhonePtr || currentPhonePtr.registrationId === record.registrationId) {
        tasks.push(this.storeDelete(`phone:${phone}`));
      }
    }

    if (markConsumed && record.expiresAt > this.nowFn()) {
      tasks.push(
        this.storeSet(`consumed:${record.registrationId}`, { consumedAt: this.nowFn() }, record.expiresAt)
      );
    }

    await Promise.all(tasks);
  }

  buildTokenFromRecord(record) {
    return this.encryptPendingToken({
      v: 1,
      kind: record.kind || 'registration',
      registrationId: record.registrationId,
      otpVersion: record.otpVersion,
      resendCount: record.resendCount,
      expiresAt: record.expiresAt,
      emailOtpHash: record.emailOtpHash,
      phoneOtpHash: record.phoneOtpHash,
      registrationData: record.registrationData
    });
  }

  async createPendingRegistration(registrationData, { kind = 'registration' } = {}) {
    const email = normalizeEmail(registrationData.seller_email);
    const phone = normalizePhone(registrationData.seller_phone_number);
    const normalizedData = {
      ...registrationData,
      seller_email: email,
      seller_phone_number: phone
    };

    // Invalidate any prior unverified pending registration for the same email/phone.
    if (email) {
      const priorEmailPtr = await this.storeGet(`email:${email}`);
      if (priorEmailPtr?.registrationId) {
        const priorRecord = await this.storeGet(`id:${priorEmailPtr.registrationId}`);
        if (priorRecord) {
          await this.clearRecord(priorRecord, { markConsumed: true });
        }
      }
    }

    const registrationId = crypto.randomUUID();
    const otpVersion = 1;
    const expiresAt = this.nowFn() + REGISTRATION_OTP_TTL_MS;
    const emailCode = generateSecureOtp();
    const phoneCode = phone ? generateSecureOtp() : null;

    const record = {
      kind,
      registrationId,
      otpVersion,
      resendCount: 0,
      attempts: 0,
      otpLocked: false,
      expiresAt,
      createdAt: this.nowFn(),
      emailOtpHash: this.hashOtp({
        registrationId,
        otpVersion,
        identifier: email,
        otp: emailCode
      }),
      phoneOtpHash: phoneCode
        ? this.hashOtp({
            registrationId,
            otpVersion,
            identifier: phone,
            otp: phoneCode
          })
        : null,
      registrationData: normalizedData
    };

    await this.persistRecord(record);
    const pendingToken = this.buildTokenFromRecord(record);

    return {
      pendingToken,
      email,
      emailOtp: {
        expiresInMinutes: REGISTRATION_OTP_EXPIRY_MINUTES,
        code: emailCode
      },
      phoneOtp: phoneCode
        ? {
            expiresInMinutes: REGISTRATION_OTP_EXPIRY_MINUTES,
            code: phoneCode
          }
        : null
    };
  }

  async resolveRecord({ email, phone, pendingToken }) {
    const cleanEmail = normalizeEmail(email);
    const cleanPhone = normalizePhone(phone);

    let tokenPayload = null;
    if (pendingToken) {
      tokenPayload = this.decryptPendingToken(pendingToken);
      if (!tokenPayload) {
        throw new AppError(400, 'Invalid pending registration token');
      }
    }

    if (tokenPayload) {
      const consumedMarker = await this.storeGet(`consumed:${tokenPayload.registrationId}`);
      if (consumedMarker) {
        throw new AppError(400, 'Registration OTP session has already been used or superseded. Please register again.');
      }

      const stored = await this.storeGet(`id:${tokenPayload.registrationId}`);
      if (stored) {
        if (cleanEmail && normalizeEmail(stored.registrationData?.seller_email) !== cleanEmail) {
          throw new AppError(400, 'Email does not match pending registration session');
        }
        return { record: stored, tokenPayload, fromStore: true };
      }

      // Stateless fallback when Redis is absent across serverless cold starts.
      if (cleanEmail && normalizeEmail(tokenPayload.registrationData?.seller_email) !== cleanEmail) {
        throw new AppError(400, 'Email does not match pending registration session');
      }
      return {
        record: {
          kind: tokenPayload.kind || 'registration',
          registrationId: tokenPayload.registrationId,
          otpVersion: tokenPayload.otpVersion || 1,
          resendCount: tokenPayload.resendCount || 0,
          attempts: 0,
          otpLocked: false,
          expiresAt: tokenPayload.expiresAt,
          emailOtpHash: tokenPayload.emailOtpHash,
          phoneOtpHash: tokenPayload.phoneOtpHash || null,
          registrationData: tokenPayload.registrationData
        },
        tokenPayload,
        fromStore: false
      };
    }

    if (cleanEmail) {
      const emailPtr = await this.storeGet(`email:${cleanEmail}`);
      if (emailPtr?.registrationId) {
        const stored = await this.storeGet(`id:${emailPtr.registrationId}`);
        if (stored) {
          return { record: stored, tokenPayload: null, fromStore: true };
        }
      }
    }

    if (cleanPhone) {
      const phonePtr = await this.storeGet(`phone:${cleanPhone}`);
      if (phonePtr?.registrationId) {
        const stored = await this.storeGet(`id:${phonePtr.registrationId}`);
        if (stored) {
          return { record: stored, tokenPayload: null, fromStore: true };
        }
      }
    }

    return { record: null, tokenPayload: null, fromStore: false };
  }

  async resendPendingRegistrationOtp({ email, phone, pendingToken }) {
    const { record } = await this.resolveRecord({ email, phone, pendingToken });
    if (!record) {
      return null;
    }

    if (record.expiresAt <= this.nowFn()) {
      await this.clearRecord(record, { markConsumed: false });
      return null;
    }

    if ((record.resendCount || 0) >= MAX_RESEND_COUNT) {
      throw new AppError(429, 'Maximum OTP resend limit reached. Please register again.');
    }

    const targetEmail = normalizeEmail(record.registrationData?.seller_email);
    const targetPhone = normalizePhone(record.registrationData?.seller_phone_number);
    const nextVersion = (record.otpVersion || 1) + 1;
    const nextExpiresAt = this.nowFn() + REGISTRATION_OTP_TTL_MS;
    const nextEmailCode = generateSecureOtp();
    const nextPhoneCode = targetPhone ? generateSecureOtp() : null;

    const updatedRecord = {
      ...record,
      otpVersion: nextVersion,
      resendCount: (record.resendCount || 0) + 1,
      attempts: 0,
      otpLocked: false,
      expiresAt: nextExpiresAt,
      emailOtpHash: this.hashOtp({
        registrationId: record.registrationId,
        otpVersion: nextVersion,
        identifier: targetEmail,
        otp: nextEmailCode
      }),
      phoneOtpHash: nextPhoneCode
        ? this.hashOtp({
            registrationId: record.registrationId,
            otpVersion: nextVersion,
            identifier: targetPhone,
            otp: nextPhoneCode
          })
        : null
    };

    await this.persistRecord(updatedRecord);
    const nextPendingToken = this.buildTokenFromRecord(updatedRecord);

    return {
      pendingToken: nextPendingToken,
      email: targetEmail,
      phone: targetPhone,
      emailOtp: {
        expiresInMinutes: REGISTRATION_OTP_EXPIRY_MINUTES,
        code: nextEmailCode
      },
      phoneOtp: nextPhoneCode
        ? {
            expiresInMinutes: REGISTRATION_OTP_EXPIRY_MINUTES,
            code: nextPhoneCode
          }
        : null
    };
  }

  async acquireVerificationLock(registrationId) {
    const lockKey = `${REDIS_PREFIX}lock:${registrationId}`;
    const redis = await this.getRedisClient();
    if (redis) {
      try {
        const acquired = await redis.set(lockKey, '1', { NX: true, EX: LOCK_TTL_SECONDS });
        if (!acquired) {
          throw new AppError(409, 'OTP verification already in progress. Please wait.');
        }
        return async () => {
          try {
            await redis.del(lockKey);
          } catch {
            // Ignore lock release failures; lock expires via EX.
          }
        };
      } catch (err) {
        if (err instanceof AppError) {
          throw err;
        }
      }
    }

    if (this.inFlightLocks.has(registrationId)) {
      throw new AppError(409, 'OTP verification already in progress. Please wait.');
    }
    this.inFlightLocks.add(registrationId);
    return async () => {
      this.inFlightLocks.delete(registrationId);
    };
  }

  async verifyPendingRegistrationOtp({ email, phone, otp, emailOtp, phoneOtp, pendingToken }) {
    const { record, tokenPayload, fromStore } = await this.resolveRecord({ email, phone, pendingToken });
    if (!record) {
      return { found: false };
    }

    if (fromStore && tokenPayload && tokenPayload.otpVersion !== record.otpVersion) {
      throw new AppError(400, 'Verification code is outdated. Please use the latest OTP sent to your email.');
    }

    if (record.expiresAt <= this.nowFn()) {
      await this.clearRecord(record, { markConsumed: false });
      throw new AppError(400, 'Email OTP expired. Please register again.');
    }

    if (record.otpLocked || (record.attempts || 0) >= MAX_OTP_ATTEMPTS) {
      throw new AppError(429, 'Too many invalid OTP attempts. Please resend a new verification code.');
    }

    const recordEmail = normalizeEmail(record.registrationData?.seller_email);
    const recordPhone = normalizePhone(record.registrationData?.seller_phone_number);

    const targetEmailOtp = emailOtp || ((email || pendingToken) && otp ? otp : null) || (!phone ? otp : null);
    const targetPhoneOtp = phoneOtp || (phone && otp && !email && !pendingToken ? otp : null);

    let emailVerified = false;
    let phoneVerified = false;
    let verificationAttempted = false;

    if (targetEmailOtp) {
      verificationAttempted = true;
      const candidateHash = this.hashOtp({
        registrationId: record.registrationId,
        otpVersion: record.otpVersion,
        identifier: recordEmail,
        otp: String(targetEmailOtp).trim()
      });

      if (!safeEqualHex(record.emailOtpHash, candidateHash)) {
        const nextAttempts = (record.attempts || 0) + 1;
        const locked = nextAttempts >= MAX_OTP_ATTEMPTS;
        await this.persistRecord({
          ...record,
          attempts: nextAttempts,
          otpLocked: locked
        });
        if (locked) {
          throw new AppError(429, 'Too many invalid OTP attempts. Please resend a new verification code.');
        }
        throw new AppError(400, 'Email OTP Invalid OTP');
      }
      emailVerified = true;
    }

    if (targetPhoneOtp && recordPhone && record.phoneOtpHash) {
      verificationAttempted = true;
      const candidateHash = this.hashOtp({
        registrationId: record.registrationId,
        otpVersion: record.otpVersion,
        identifier: recordPhone,
        otp: String(targetPhoneOtp).trim()
      });

      if (!safeEqualHex(record.phoneOtpHash, candidateHash)) {
        const nextAttempts = (record.attempts || 0) + 1;
        const locked = nextAttempts >= MAX_OTP_ATTEMPTS;
        await this.persistRecord({
          ...record,
          attempts: nextAttempts,
          otpLocked: locked
        });
        if (locked) {
          throw new AppError(429, 'Too many invalid OTP attempts. Please resend a new verification code.');
        }
        throw new AppError(400, 'Phone OTP Invalid OTP');
      }
      phoneVerified = true;
    }

    if (!verificationAttempted) {
      throw new AppError(400, 'Verification code (email OTP) must be provided');
    }

    const releaseLock = await this.acquireVerificationLock(record.registrationId);

    return {
      found: true,
      kind: record.kind || 'registration',
      registrationId: record.registrationId,
      registrationData: record.registrationData,
      emailVerified,
      phoneVerified,
      releaseLock,
      consume: async () => {
        await this.clearRecord(record, { markConsumed: true });
      }
    };
  }
}

