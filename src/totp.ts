import { generateSync, createGuardrails } from 'otplib';

// otplib refuses secrets shorter than 16 bytes by default, but many real
// services hand out 16-char (80-bit) secrets, so accept 10 bytes and up.
const guardrails = createGuardrails({ MIN_SECRET_BYTES: 10 });

export function generateTotp(secret: string): string {
  return generateSync({ secret, guardrails });
}

export function totpTimeRemaining(): number {
  const step = 30;
  return step - (Math.floor(Date.now() / 1000) % step);
}

/**
 * Clean up a user-supplied base32 secret: drop all whitespace (keys are often
 * shown as "abcd efgh ijkl ..."), drop trailing "=" padding, upper-case it.
 */
export function normalizeSecret(raw: string): string {
  return raw.replace(/\s+/g, '').replace(/=+$/, '').toUpperCase();
}

/** Returns an error message, or null when the (normalized) secret is usable. */
export function validateSecret(secret: string): string | null {
  if (!secret) return '`secret` is empty';
  const bad = secret.match(/[^A-Z2-7]/);
  if (bad) return `\`secret\` is not base32: unexpected character "${bad[0]}" (allowed: A-Z, 2-7)`;
  try {
    generateTotp(secret);
  } catch (err) {
    const msg = (err as Error).message;
    if (/padding/i.test(msg)) {
      return `\`secret\` has an invalid base32 length (${secret.length} chars), probably truncated or mistyped`;
    }
    return `\`secret\` rejected: ${msg}`;
  }
  return null;
}
