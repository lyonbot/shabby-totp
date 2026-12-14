import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { loadConfig, saveAppToConfig, findApp } from './config';
import { generateTotp, totpTimeRemaining, normalizeSecret, validateSecret } from './totp';

export const router = Router();

const APP_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const MAX_DESC = 200;

function sha256(s: string): Buffer {
  return crypto.createHash('sha256').update(s).digest();
}

function authMiddleware(req: Request, res: Response): boolean {
  const config = loadConfig();
  const key = req.headers['x-api-key'];
  // constant-time compare (hash first so lengths always match)
  if (typeof key !== 'string' || !crypto.timingSafeEqual(sha256(key), sha256(String(config.apiKey)))) {
    res.status(401).json({ error: 'Unauthorized' });
    return false;
  }
  return true;
}

// GET /access/:appId — return current TOTP code
router.get('/access/:appId', (req, res) => {
  if (!authMiddleware(req, res)) return;

  const { appId } = req.params;
  const app = findApp(loadConfig(), appId);

  if (!app) {
    res.status(404).json({ error: `App "${appId}" not found` });
    return;
  }

  let code: string;
  try {
    code = generateTotp(normalizeSecret(app.secret)); // tolerate hand-edited secrets with spaces
  } catch (err) {
    res.status(500).json({ error: `App "${appId}" has an unusable secret: ${(err as Error).message}` });
    return;
  }
  const remaining = totpTimeRemaining();
  res.json({ appId, desc: app.desc ?? appId, code, expiresIn: remaining });
});

// POST /access/:appId — create or update an app record
router.post('/access/:appId', (req, res) => {
  if (!authMiddleware(req, res)) return;

  const { appId } = req.params;
  const { secret, desc } = (req.body ?? {}) as { secret?: unknown; desc?: unknown };

  if (!APP_ID_RE.test(appId)) {
    res.status(400).json({ error: 'appId must be 1-64 chars of letters, digits, ".", "_" or "-"' });
    return;
  }
  if (typeof secret !== 'string') {
    res.status(400).json({ error: '`secret` (base32 string) is required' });
    return;
  }
  if (desc != null && typeof desc !== 'string') {
    res.status(400).json({ error: '`desc` must be a string' });
    return;
  }

  const cleanSecret = normalizeSecret(secret);
  const secretError = validateSecret(cleanSecret);
  if (secretError) {
    res.status(400).json({ error: secretError });
    return;
  }

  const descValue = (desc ?? '').trim().slice(0, MAX_DESC) || appId;
  const code = generateTotp(cleanSecret);
  saveAppToConfig(appId, { secret: cleanSecret, desc: descValue });

  res.status(201).json({ appId, desc: descValue, code, expiresIn: totpTimeRemaining() });
});
