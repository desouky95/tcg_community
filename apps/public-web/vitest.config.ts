import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Vitest does not read the `#lib/*` path from tsconfig.json.
  resolve: { alias: { "#lib": fileURLToPath(new URL("./src/lib", import.meta.url)) } },
});
