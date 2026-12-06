import test from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.REDIS_URL = '';

const { PendingRegistrationService } = await import('../src/modules/identity/services/pendingRegistrationService.js');
const { AuthService } = await import('../src/modules/identity/services/authService.js');
const { IdentityRepository } = await import('../src/modules/identity/repositories/identityRepository.js');
const { TokenService } = await import('../src/modules/identity/services/tokenService.js');
const {
  registerSchema,
  resendOtpSchema,
  verifyRegistrationOtpSchema
} = await import('../src/modules/identity/dtos/authSchemas.js');

const TEST_SECRET = 'test-pending-registration-secret-2026';

const createRegistrationPayload = (overrides = {}) => ({
  seller_full_name: 'Aarav Mehta',
  seller_email: 'aarav.mehta@gmail.com',
  seller_phone_number: '+919811112233',
  seller_password: 'Strong@Password123',
  shop_name: 'Mehta Artisan Goods',
  shop_type: 'goods',
  categories: ['home_decor'],
  subcategories: ['handmade'],
  ...overrides
});

function createHarness({ nowFn } = {}) {
  const dbUsers = [];
  const dbShops = [];
  const dbOtpWrites = [];
  const sentEmails = [];
  const syncEvents = [];

  const pendingRegistrationService = new PendingRegistrationService({
    secret: TEST_SECRET,
    cache: { ensureRedisClient: async () => null },
    nowFn
  });

  const identityRepository = {
    async findUserByEmail(email) {
      return dbUsers.find((u) => u.email.toLowerCase() === String(email).toLowerCase()) || null;
    },
    async findUserByPhone(phone) {
      return dbUsers.find((u) => u.phone === phone) || null;
    },
    async findUserByEmailOrPhone(emailOrPhone) {
      return (
        dbUsers.find(
          (u) =>
            u.email.toLowerCase() === String(emailOrPhone).toLowerCase() ||
            u.phone === emailOrPhone
        ) || null
      );
    },
    async createVerifiedSellerAccountAndShop(data) {
      const existingEmail = dbUsers.find(
        (u) => u.email.toLowerCase() === String(data.seller_email).toLowerCase()
      );
      if (existingEmail) {
        const { AppError } = await import('../src/shared/base/AppError.js');
        throw new AppError(409, 'Email already registered');
      }
      if (data.seller_phone_number) {
        const existingPhone = dbUsers.find((u) => u.phone === data.seller_phone_number);
        if (existingPhone) {
          const { AppError } = await import('../src/shared/base/AppError.js');
          throw new AppError(409, 'Phone already registered');
        }
      }

      const user = {
        user_id: data.user_id,
        seller_id: data.seller_id,
        seller_full_name: data.seller_full_name,
        full_name: data.seller_full_name,
        seller_email: data.seller_email,
        email: data.seller_email,
        seller_phone_number: data.seller_phone_number,
        phone: data.seller_phone_number,
        seller_password_hash: data.seller_password_hash,
        password_hash: data.seller_password_hash,
        email_verified: Boolean(data.email_verified),
        phone_verified: Boolean(data.phone_verified),
        seller_account_status: 'active',
        seller_verification_status: 'verified'
      };
      const shop = {
        shop_id: data.shop_id,
        seller_id: data.seller_id,
        user_id: data.user_id,
        shop_name: data.shop_name,
        shop_slug: `${data.shop_name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${data.shop_id.slice(-6)}`,
        shop_type: data.shop_type,
        shop_status: 'active',
        categories: data.categories,
        subcategories: data.subcategories
      };

      dbUsers.push(user);
      dbShops.push(shop);
      return { user, shop };
    }
  };

  const otpService = {
    async issueOtp(args) {
      dbOtpWrites.push({ action: 'issueOtp', args });
      return { expiresInMinutes: 10, code: '000000' };
    },
    async verifyOtpCode(args) {
      dbOtpWrites.push({ action: 'verifyOtpCode', args });
      return { valid: false, reason: 'Should not hit DB OTP during registration' };
    }
  };

  const emailService = {
    async sendVerificationEmail(to, code, purpose) {
      sentEmails.push({ to, code, purpose });
    }
  };

  let idCounter = 0;
  const idGenerator = {
    createUserId: () => `UR-TEST-${++idCounter}`,
    createSellerId: () => `USR-TEST-${idCounter}`,
    createShopId: () => `SHP-TEST-${idCounter}`
  };

  const tokenService = new TokenService();
  const authService = new AuthService({
    identityRepository,
    otpService,
    pendingRegistrationService,
    tokenService,
    emailService,
    idGenerator,
    syncDispatcher: (eventType, entityId) => {
      syncEvents.push({ eventType, entityId });
    }
  });

  return {
    authService,
    pendingRegistrationService,
    dbUsers,
    dbShops,
    dbOtpWrites,
    sentEmails,
    syncEvents
  };
}

test('registration writes zero user/shop/OTP records to DB before OTP verification succeeds', async () => {
  const h = createHarness();
  const parsed = registerSchema.parse(createRegistrationPayload());

  const regRes = await h.authService.registerSeller(parsed);

  assert.equal(regRes.statusCode, 200);
  assert.equal(regRes.body.pending, true);
  assert.ok(regRes.body.pendingToken);
  assert.equal(regRes.body.email, 'aarav.mehta@gmail.com');
  assert.equal(regRes.body.ids, undefined);
  assert.equal(regRes.body.token, undefined);

  assert.equal(h.dbUsers.length, 0, 'No seller user should exist in DB before OTP verification');
  assert.equal(h.dbShops.length, 0, 'No shop should exist in DB before OTP verification');
  assert.equal(h.dbOtpWrites.length, 0, 'No DB OTP rows should be created during registration');
  assert.equal(h.syncEvents.length, 0, 'No ShopUpdated sync event should fire before verification');
  assert.equal(h.sentEmails.length, 1);

  const decrypted = h.pendingRegistrationService.decryptPendingToken(regRes.body.pendingToken);
  assert.ok(decrypted);
  assert.equal(decrypted.registrationData.seller_password, undefined);
  assert.ok(decrypted.registrationData.seller_password_hash.startsWith('$2'));

  const otp = regRes.body.dev_otp?.email;
  assert.match(otp, /^\d{6}$/);

  const verifyInput = verifyRegistrationOtpSchema.parse({
    email: 'aarav.mehta@gmail.com',
    otp,
    pendingToken: regRes.body.pendingToken
  });
  const verifyRes = await h.authService.verifyRegistrationOtp(verifyInput);

  assert.equal(verifyRes.message, 'OTP verified successfully');
  assert.ok(verifyRes.token);
  assert.equal(verifyRes.seller.email_verified, true);
  assert.equal(verifyRes.seller.seller_verification_status, 'verified');
  assert.equal(h.dbUsers.length, 1);
  assert.equal(h.dbShops.length, 1);
  assert.equal(h.dbOtpWrites.length, 0);
  assert.equal(h.syncEvents.length, 1);
  assert.equal(h.syncEvents[0].eventType, 'ShopUpdated');

  // Replay of same OTP or pendingToken must fail
  await assert.rejects(
    () => h.authService.verifyRegistrationOtp(verifyInput),
    (err) => err.statusCode === 400
  );
  assert.equal(h.dbUsers.length, 1);
});

test('resendOtp rotates OTP without DB writes and invalidates previous OTP and pendingToken', async () => {
  const h = createHarness();
  const regRes = await h.authService.registerSeller(
    registerSchema.parse(createRegistrationPayload())
  );
  const firstOtp = regRes.body.dev_otp.email;
  const firstToken = regRes.body.pendingToken;

  const resendInput = resendOtpSchema.parse({
    email: 'aarav.mehta@gmail.com',
    purpose: 'registration_email'
  });
  const resendRes = await h.authService.resendOtp(resendInput);

  assert.equal(resendRes.pending, true);
  assert.ok(resendRes.pendingToken);
  assert.notEqual(resendRes.pendingToken, firstToken);
  assert.equal(h.dbUsers.length, 0);
  assert.equal(h.dbShops.length, 0);
  assert.equal(h.dbOtpWrites.length, 0);
  assert.equal(h.sentEmails.length, 2);

  // Old OTP with old token must be rejected
  await assert.rejects(
    () =>
      h.authService.verifyRegistrationOtp({
        email: 'aarav.mehta@gmail.com',
        otp: firstOtp,
        pendingToken: firstToken
      }),
    (err) => err.statusCode === 400
  );

  // Old OTP with email-only must also be rejected unless it happened to match new random code
  const newOtp = resendRes.body?.dev_otp?.email ?? resendRes.dev_otp.email;
  if (firstOtp !== newOtp) {
    await assert.rejects(
      () =>
        h.authService.verifyRegistrationOtp({
          email: 'aarav.mehta@gmail.com',
          otp: firstOtp
        }),
      (err) => err.statusCode === 400
    );
  }

  // New OTP succeeds with email-only lookup as well
  const verifyRes = await h.authService.verifyRegistrationOtp({
    email: 'aarav.mehta@gmail.com',
    otp: newOtp
  });
  assert.ok(verifyRes.token);
  assert.equal(h.dbUsers.length, 1);
});

test('verifyRegistrationOtp supports stateless pendingToken fallback when memory store is empty', async () => {
  const h1 = createHarness();
  const regRes = await h1.authService.registerSeller(
    registerSchema.parse(createRegistrationPayload())
  );
  const otp = regRes.body.dev_otp.email;

  // Simulate a fresh cold-started serverless instance with empty memoryStore
  const h2 = createHarness();
  const verifyInput = verifyRegistrationOtpSchema.parse({
    email: 'aarav.mehta@gmail.com',
    otp,
    pendingToken: regRes.body.pendingToken
  });
  const verifyRes = await h2.authService.verifyRegistrationOtp(verifyInput);

  assert.ok(verifyRes.token);
  assert.equal(verifyRes.seller.seller_email, 'aarav.mehta@gmail.com');
  assert.equal(h2.dbUsers.length, 1);
  assert.equal(h2.dbShops.length, 1);
});

test('verifyRegistrationOtp enforces attempt limits and expiry', async () => {
  let fakeNow = 1_700_000_000_000;
  const h = createHarness({ nowFn: () => fakeNow });

  const regRes = await h.authService.registerSeller(
    registerSchema.parse(createRegistrationPayload())
  );
  const wrongOtp = regRes.body.dev_otp.email === '111111' ? '222222' : '111111';

  for (let i = 0; i < 4; i += 1) {
    await assert.rejects(
      () =>
        h.authService.verifyRegistrationOtp({
          email: 'aarav.mehta@gmail.com',
          otp: wrongOtp,
          pendingToken: regRes.body.pendingToken
        }),
      (err) => err.statusCode === 400
    );
  }

  // 5th failed attempt locks OTP
  await assert.rejects(
    () =>
      h.authService.verifyRegistrationOtp({
        email: 'aarav.mehta@gmail.com',
        otp: wrongOtp,
        pendingToken: regRes.body.pendingToken
      }),
    (err) => err.statusCode === 429
  );
  assert.equal(h.dbUsers.length, 0);

  // Resend unlocks and issues a fresh OTP
  const resendRes = await h.authService.resendOtp({
    email: 'aarav.mehta@gmail.com',
    pendingToken: regRes.body.pendingToken
  });

  // Advance clock past 10 minutes
  fakeNow += 11 * 60 * 1000;
  await assert.rejects(
    () =>
      h.authService.verifyRegistrationOtp({
        email: 'aarav.mehta@gmail.com',
        otp: resendRes.dev_otp.email,
        pendingToken: resendRes.pendingToken
      }),
    (err) => err.statusCode === 400
  );
  assert.equal(h.dbUsers.length, 0);
});

test('registerSeller checks uniqueness against existing DB users before sending OTP', async () => {
  const h = createHarness();
  h.dbUsers.push({
    user_id: 'UR-EXISTING',
    seller_id: 'USR-EXISTING',
    email: 'aarav.mehta@gmail.com',
    phone: '+919811112233',
    email_verified: true
  });

  await assert.rejects(
    () => h.authService.registerSeller(registerSchema.parse(createRegistrationPayload())),
    (err) => err.statusCode === 409
  );
  assert.equal(h.sentEmails.length, 0);
});

test('IdentityRepository.createVerifiedSellerAccountAndShop rolls back PG when Mongo write fails', async () => {
  const executedQueries = [];
  let released = false;
  let mongoDeleteCalled = false;

  const fakePgPool = {
    async connect() {
      return {
        async query(sql) {
          executedQueries.push(sql.trim().split(/\s+/)[0]);
          if (sql.includes('SELECT user_id FROM seller_users')) {
            return { rows: [] };
          }
          if (sql.includes('INSERT INTO seller_users')) {
            return { rows: [{ user_id: 'UR-1', seller_id: 'USR-1', email: 'a@gmail.com' }] };
          }
          return { rows: [] };
        },
        release() {
          released = true;
        }
      };
    }
  };

  const failingShopModel = {
    async create() {
      throw new Error('MongoDB write failure');
    },
    async deleteOne() {
      mongoDeleteCalled = true;
    }
  };

  const repo = new IdentityRepository({
    dbPool: fakePgPool,
    sellerShopModel: failingShopModel
  });

  await assert.rejects(
    () =>
      repo.createVerifiedSellerAccountAndShop({
        user_id: 'UR-1',
        seller_id: 'USR-1',
        shop_id: 'SHP-1',
        seller_full_name: 'Aarav',
        seller_email: 'a@gmail.com',
        seller_password_hash: 'hash',
        shop_name: 'Test Shop',
        shop_type: 'goods',
        categories: ['home_decor'],
        subcategories: ['handmade']
      }),
    /MongoDB write failure/
  );

  assert.ok(executedQueries.includes('BEGIN'));
  assert.ok(executedQueries.includes('ROLLBACK'));
  assert.ok(!executedQueries.includes('COMMIT'));
  assert.equal(mongoDeleteCalled, false);
  assert.equal(released, true);
});

test('IdentityRepository.createVerifiedSellerAccountAndShop compensates Mongo and maps 23505 race condition to 409', async () => {
  let deletedShopFilter = null;
  const pgCommitFailPool = {
    async connect() {
      return {
        async query(sql) {
          if (sql.includes('SELECT user_id FROM seller_users')) return { rows: [] };
          if (sql.includes('INSERT INTO seller_users')) return { rows: [{ user_id: 'UR-2', seller_id: 'USR-2' }] };
          if (sql.trim() === 'COMMIT') throw new Error('Commit failed');
          return { rows: [] };
        },
        release() {}
      };
    }
  };
  const shopModel = {
    async create(doc) {
      return doc;
    },
    async deleteOne(filter) {
      deletedShopFilter = filter;
    }
  };

  const repoCommitFail = new IdentityRepository({
    dbPool: pgCommitFailPool,
    sellerShopModel: shopModel
  });

  await assert.rejects(
    () =>
      repoCommitFail.createVerifiedSellerAccountAndShop({
        user_id: 'UR-2',
        seller_id: 'USR-2',
        shop_id: 'SHP-2',
        seller_full_name: 'Aarav',
        seller_email: 'a@gmail.com',
        seller_password_hash: 'hash',
        shop_name: 'Test Shop',
        shop_type: 'goods',
        categories: ['home_decor'],
        subcategories: ['handmade']
      }),
    /Commit failed/
  );
  assert.deepEqual(deletedShopFilter, { shop_id: 'SHP-2' });

  const pgUniqueRacePool = {
    async connect() {
      return {
        async query(sql) {
          if (sql.includes('SELECT user_id FROM seller_users')) return { rows: [] };
          if (sql.includes('INSERT INTO seller_users')) {
            const err = new Error('duplicate key value violates unique constraint');
            err.code = '23505';
            err.constraint = 'seller_users_email_key';
            throw err;
          }
          return { rows: [] };
        },
        release() {}
      };
    }
  };

  const repoRace = new IdentityRepository({
    dbPool: pgUniqueRacePool,
    sellerShopModel: shopModel
  });

  await assert.rejects(
    () =>
      repoRace.createVerifiedSellerAccountAndShop({
        user_id: 'UR-3',
        seller_id: 'USR-3',
        shop_id: 'SHP-3',
        seller_full_name: 'Aarav',
        seller_email: 'a@gmail.com',
        seller_password_hash: 'hash',
        shop_name: 'Test Shop',
        shop_type: 'goods',
        categories: ['home_decor'],
        subcategories: ['handmade']
      }),
    (err) => err.statusCode === 409 && /Email already registered/i.test(err.message)
  );
});
