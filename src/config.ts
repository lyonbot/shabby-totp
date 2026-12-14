import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';

export interface AppConfig {
  secret: string;
  desc: string;
}

export interface ListenConfig {
  port?: number;
  host?: string;
  sockfile?: string;
}

export interface Config {
  apiKey: string;
  listen?: ListenConfig;
  apps: Record<string, AppConfig>;
}

const CONFIG_PATH = path.resolve(process.cwd(), 'config.yml');

export function loadConfig(): Config {
  if (!fs.existsSync(CONFIG_PATH)) {
    throw new Error(`config.yml not found at ${CONFIG_PATH}`);
  }
  const raw = fs.readFileSync(CONFIG_PATH, 'utf-8');
  const parsed = yaml.load(raw) as Config | undefined;
  if (!parsed || typeof parsed !== 'object') throw new Error('config.yml is empty or not a mapping');
  if (!parsed.apiKey) throw new Error('config.yml missing apiKey');
  if (!parsed.apps || typeof parsed.apps !== 'object') parsed.apps = {};
  return parsed;
}

/** Look up an app by id, ignoring inherited keys like "constructor". */
export function findApp(config: Config, appId: string): AppConfig | undefined {
  if (!Object.prototype.hasOwnProperty.call(config.apps, appId)) return undefined;
  const app = config.apps[appId];
  return app && typeof app.secret === 'string' ? app : undefined;
}

export function saveAppToConfig(appId: string, app: AppConfig): void {
  const config = loadConfig();
  config.apps[appId] = app;
  // write to a temp file then rename, so a crash mid-write can't leave a
  // truncated config.yml behind
  const tmp = `${CONFIG_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, yaml.dump(config), 'utf-8');
  fs.renameSync(tmp, CONFIG_PATH);
}
