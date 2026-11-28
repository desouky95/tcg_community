import { existsSync } from 'node:fs'

const appRoot = new URL('../', import.meta.url)

// Ace can run from the source app or its compiled build directory.
export const envRoot =
  ['../../', '../../../']
    .map((path) => new URL(path, appRoot))
    .find((root) => existsSync(new URL('pnpm-workspace.yaml', root))) ?? appRoot
