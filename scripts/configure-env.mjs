import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rawUrl = (process.env.NG_APP_API_BASE_URL || process.env.API_BASE_URL || '').trim();
if (!rawUrl) {
  console.log('[configure-env] Using existing src/environments/environment.prod.ts');
  process.exit(0);
}

const normalizedUrl = rawUrl.replace(/\/+$/, '') || '/api';
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const targetPath = path.resolve(scriptDir, '../src/environments/environment.prod.ts');

const content = `export const environment = {
  production: true,
  apiBaseUrl: ${JSON.stringify(normalizedUrl)},
};
`;

fs.writeFileSync(targetPath, content, 'utf8');
console.log(`[configure-env] Set production apiBaseUrl to ${normalizedUrl}`);
