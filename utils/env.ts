// import * as fs from 'fs';

// export interface EnvConfig {
//   baseUrl: string;
//   username: string;
//   password: string;
//   downloadDropdownOption: string;
// }

// export function getEnv(env: string): EnvConfig {
//   const path = `./config/${env}.env.json`;
//   if (!fs.existsSync(path)) throw new Error(`Missing config file: ${path}`);
//   return JSON.parse(fs.readFileSync(path, 'utf-8')) as EnvConfig;
// }




import * as fs from 'fs';

export interface EnvConfig {
  baseUrl: string;
  username: string;
  password: string;
  downloadDropdownOption: string;
  certificatePassword?: string;
}

/**
 * Loads environment variables.
 * - Local machine → loads JSON file: ./config/dev.env.json
 * - GitHub Actions → loads from secrets
 */
export function getEnv(env: string): EnvConfig {
  // 🟢 CI/CD Mode → Values from GitHub Secrets
  if (process.env.CI === 'true') {
    return {
      baseUrl: process.env.BASE_URL || '',
      username: process.env.USERNAME || '',
      password: process.env.PASSWORD || '',
      downloadDropdownOption: process.env.DROPDOWN_OPTION || '',
      certificatePassword: process.env.CERT_PASSWORD || '',
    };
  }

  // 🟢 LOCAL MODE → Load JSON file
  const path = `./config/${env}.env.json`;
  if (!fs.existsSync(path)) {
    throw new Error(`Missing config file: ${path}`);
  }

  const config = JSON.parse(fs.readFileSync(path, 'utf-8'));

  return {
    baseUrl: config.baseUrl,
    username: config.username,
    password: config.password,
    downloadDropdownOption: config.downloadDropdownOption,
    certificatePassword: config.certificatePassword,
  };
}
