import { generateSync } from 'otplib';

export function generateTotp(secret: string): string {
  return generateSync({ secret });
}

export function totpTimeRemaining(): number {
  const step = 30;
  return step - (Math.floor(Date.now() / 1000) % step);
}
