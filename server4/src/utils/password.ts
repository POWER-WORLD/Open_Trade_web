import crypto from 'node:crypto';

const PBKDF2_ITERATIONS = 120000;
const PBKDF2_LENGTH = 64;
const PBKDF2_DIGEST = 'sha512';

export function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  return new Promise((resolve, reject) => {
    crypto.pbkdf2(password, salt, PBKDF2_ITERATIONS, PBKDF2_LENGTH, PBKDF2_DIGEST, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(`pbkdf2$${PBKDF2_ITERATIONS}$${salt}$${derivedKey.toString('hex')}`);
    });
  });
}
