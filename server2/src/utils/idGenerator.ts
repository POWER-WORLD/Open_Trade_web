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
  existsByEitherId: (user_id: string, buyer_id: string) => Promise<boolean>,
): Promise<{ user_id: string; buyer_id: string }> {
  for (let attempt = 0; attempt < MAX_ID_GENERATION_ATTEMPTS; attempt += 1) {
    const user_id = buildCustomId('UR');
    const buyer_id = buildCustomId('UBR');
    const alreadyExists = await existsByEitherId(user_id, buyer_id);

    if (!alreadyExists) {
      return { user_id, buyer_id };
    }
  }

  throw new AppError(500, 'Unable to allocate unique identifiers.');
}
