import express from 'express';
import fs from 'fs';
import { router } from './routes';
import { loadConfig } from './config';
import { getDb } from './db';
import { logger } from './logger';

const app = express();
app.use(express.json());

// Request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    logger.info({ method: req.method, url: req.url, status: res.statusCode, ms }, 'request');
  });
  next();
});

app.use(express.static('public'));
app.use(router);

try {
  const config = loadConfig();
  getDb(); // initialize DB

  const listen = config.listen ?? {};

  if (listen.sockfile) {
    if (fs.existsSync(listen.sockfile)) fs.unlinkSync(listen.sockfile);
    app.listen(listen.sockfile, () => {
      logger.info(`shabby-totp listening on ${listen.sockfile}`);
    });
  } else {
    const port = listen.port ?? (Number(process.env.PORT) || 3000);
    const host = listen.host;
    if (host) {
      app.listen(port, host, () => {
        logger.info(`shabby-totp listening on ${host}:${port}`);
      });
    } else {
      app.listen(port, () => {
        logger.info(`shabby-totp listening on :${port}`);
      });
    }
  }
} catch (err) {
  logger.error(err, 'Startup error');
  process.exit(1);
}
