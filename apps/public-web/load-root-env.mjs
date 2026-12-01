import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

// Next workers inherit --import safely; --env-file is forbidden in NODE_OPTIONS.
// loadEnvFile never overrides set vars, so the first file wins: .env.dev (non-production) over .env.
const files = process.env.NODE_ENV === 'production' ? ['.env'] : ['.env.dev', '.env'];
for (const file of files) {
  const url = new URL(`../../${file}`, import.meta.url);
  if (existsSync(url)) loadEnvFile(url);
}
