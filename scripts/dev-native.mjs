// Run as `node --env-file=.env.dev scripts/dev-native.mjs <pnpm args>`: apps run on the host with .env.dev.
// Inherited vars win over the apps' own reads of the root .env (remote DB): neither --env-file nor loadEnvFile overrides.
import { spawn } from 'node:child_process';

spawn('pnpm', process.argv.slice(2), { stdio: 'inherit' }).on('exit', (code) => process.exit(code ?? 1));
