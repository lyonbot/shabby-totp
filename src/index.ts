import express, { ErrorRequestHandler } from 'express';
import fs from 'fs';
import path from 'path';
import { router } from './routes';
import { loadConfig } from './config';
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

app.use(express.static(path.resolve(__dirname, '../public')));
app.use(router);

// Always answer with JSON, also for malformed bodies and unexpected errors
const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const status = Number(err?.status || err?.statusCode) || 500;
  if (status >= 500) logger.error(err, 'request failed');
  if (res.headersSent) return;
  res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message || 'Bad request' });
};
app.use(errorHandler);

try {
  const config = loadConfig();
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
