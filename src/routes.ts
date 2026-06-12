import { Router, Request, Response } from 'express';
import { loadConfig, saveAppToConfig } from './config';
import { upsertApp, getApp } from './db';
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

function resolveSecret(appId: string): string | null {
  // DB takes precedence over config (POST-created apps)
  const dbRecord = getApp(appId);
  if (dbRecord) return dbRecord.secret;

  const config = loadConfig();
  const app = config.apps[appId];
  if (app) return app.secret;

  return null;
}

// GET /access/:appId — return current TOTP code
router.get('/access/:appId', (req, res) => {
  if (!authMiddleware(req, res)) return;

  const { appId } = req.params;
  const secret = resolveSecret(appId);

  if (!secret) {
    res.status(404).json({ error: `App "${appId}" not found` });
    return;
  }

  const code = generateTotp(secret);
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

  // Write to DB and also sync to config.yml
  const record = upsertApp(appId, secret, descValue);
  saveAppToConfig(appId, { secret, desc: descValue });

  const code = generateTotp(secret);
  res.status(201).json({
    appId: record.id,
    desc: record.desc,
    code,
    createdAt: record.created_at,
  });
});
