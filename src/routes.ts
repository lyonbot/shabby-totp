import { Router, Request, Response } from 'express';
import { loadConfig, saveAppToConfig } from './config';
import { generateTotp, totpTimeRemaining } from './totp';

export const router = Router();

function authMiddleware(req: Request, res: Response): boolean {
  const config = loadConfig();
  const key = req.headers['x-api-key'];
  if (!key || key !== config.apiKey) {
    res.status(401).json({ error: 'Unauthorized' });
    return false;
  }
  return true;
}

// GET /access/:appId — return current TOTP code
router.get('/access/:appId', (req, res) => {
  if (!authMiddleware(req, res)) return;

  const { appId } = req.params;
  const config = loadConfig();
  const app = config.apps[appId];

  if (!app) {
    res.status(404).json({ error: `App "${appId}" not found` });
    return;
  }

  const code = generateTotp(app.secret);
  const remaining = totpTimeRemaining();
  res.json({ appId, code, expiresIn: remaining });
});

// POST /access/:appId — create or update an app record
router.post('/access/:appId', (req, res) => {
  if (!authMiddleware(req, res)) return;

  const { appId } = req.params;
  const { secret, desc } = req.body as { secret?: string; desc?: string };

  if (!secret || typeof secret !== 'string') {
    res.status(400).json({ error: '`secret` (base32 string) is required' });
    return;
  }

  const descValue = desc || appId;
  saveAppToConfig(appId, { secret, desc: descValue });

  const code = generateTotp(secret);
  res.status(201).json({ appId, desc: descValue, code });
});
