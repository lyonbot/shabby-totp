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
  const parsed = yaml.load(raw) as Config;
  if (!parsed.apiKey) throw new Error('config.yml missing apiKey');
  if (!parsed.apps) parsed.apps = {};
  return parsed;
}

export function saveAppToConfig(appId: string, app: AppConfig): void {
  const config = loadConfig();
  config.apps[appId] = app;
  fs.writeFileSync(CONFIG_PATH, yaml.dump(config), 'utf-8');
}
