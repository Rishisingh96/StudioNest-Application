import crypto from 'crypto';
import { env } from '../config/env';

/**
 * Generates a cryptographically secure 6-digit OTP (100000 - 999999).
 */
export const generateSecureOtp = (): string => {
  return String(crypto.randomInt(100000, 1000000));
};

/**
 * Computes an HMAC-SHA256 digest of an OTP/token scoped by target & purpose.
 * Prevents rainbow table attacks and cross-purpose token reuse.
 */
export const hashVerificationCode = (code: string, target: string, purpose: string): string => {
  return crypto
    .createHmac('sha256', env.OTP_SECRET)
    .update(`${purpose}:${target}:${code}`)
    .digest('hex');
};

/**
 * Constant-time comparison between stored HMAC hex hash and newly computed HMAC hex hash.
 */
export const verifyCodeHash = (
  inputCode: string,
  storedHash: string,
  target: string,
  purpose: string
): boolean => {
  const computed = hashVerificationCode(inputCode, target, purpose);
  const a = Buffer.from(computed, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
};
