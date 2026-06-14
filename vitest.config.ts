import { defineConfig } from "vitest/config";
import { join } from "path";
import { fileURLToPath } from "url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const scramjetdir = join(__dirname, "packages/core");

export default defineConfig({
  resolve: {
    alias: {
      "@rewriters": join(scramjetdir, "src/shared/rewriters"),
      "@client": join(scramjetdir, "src/client"),
      "@": join(scramjetdir, "src"),
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
  },
});
