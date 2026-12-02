import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { hashPassword } = require('../dist/utils/password.js');

test('hashPassword asynchronously produces valid pbkdf2$120000 format', async () => {
  const [hashA, hashB] = await Promise.all([
    hashPassword('TestPass!2026'),
    hashPassword('TestPass!2026'),
  ]);

  assert.notEqual(hashA, hashB);
  const parts = hashA.split('$');
  assert.equal(parts.length, 4);
  assert.equal(parts[0], 'pbkdf2');
  assert.equal(parts[1], '120000');
  assert.equal(parts[2].length, 32);
  assert.equal(parts[3].length, 128);

  const expectedDerived = crypto.pbkdf2Sync('TestPass!2026', parts[2], 120000, 64, 'sha512').toString('hex');
  assert.equal(parts[3], expectedDerived);
});
