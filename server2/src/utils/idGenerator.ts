import crypto from 'node:crypto';

import { AppError } from './appError';

const ALPHANUMERIC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const MAX_ID_GENERATION_ATTEMPTS = 30;

function randomSixDigitNumber(): string {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
}

function randomAlphaNumeric(length: number): string {
  const bytes = crypto.randomBytes(length);
  let output = '';

  for (let index = 0; index < length; index += 1) {
    const byteValue = bytes[index] ?? 0;
    output += ALPHANUMERIC[byteValue % ALPHANUMERIC.length];
  }

  return output;
}

export function buildCustomId(prefix: 'UR' | 'UBR'): string {
  return `${prefix}-${randomSixDigitNumber()}-${randomAlphaNumeric(6)}`;
}

export async function generateUniqueBuyerIdentifiers(
  existsByEitherId: (userId: string, buyerId: string) => Promise<boolean>,
): Promise<{ userId: string; buyerId: string }> {
  for (let attempt = 0; attempt < MAX_ID_GENERATION_ATTEMPTS; attempt += 1) {
    const userId = buildCustomId('UR');
    const buyerId = buildCustomId('UBR');
    const alreadyExists = await existsByEitherId(userId, buyerId);

    if (!alreadyExists) {
      return { userId, buyerId };
    }
  }

  throw new AppError(500, 'Unable to allocate unique identifiers.');
}
