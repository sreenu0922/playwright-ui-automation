import * as fs from 'fs';

export interface EnvConfig {
  baseUrl: string;
  username: string;
  password: string;
  downloadDropdownOption: string;
}

export function getEnv(env: string): EnvConfig {
  const path = `./config/${env}.env.json`;
  if (!fs.existsSync(path)) throw new Error(`Missing config file: ${path}`);
  return JSON.parse(fs.readFileSync(path, 'utf-8')) as EnvConfig;
}
