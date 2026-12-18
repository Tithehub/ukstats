import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Exercise server authorization handlers directly, without the app's RPC transform.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["src/lib/sponsor-security.test.ts", "src/lib/banner-*.test.ts"],
    maxWorkers: 2,
  },
});
