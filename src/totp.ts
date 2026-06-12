import { totp } from 'otplib';

export function generateTotp(secret: string): string {
  return totp.generate(secret);
}

export function totpTimeRemaining(): number {
  const step = 30;
  return step - (Math.floor(Date.now() / 1000) % step);
}
