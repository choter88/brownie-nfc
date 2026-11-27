import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// The public test master from spec Appendix A.3. Tests only.
const TEST_MASTER = "000102030405060708090A0B0C0D0E0F101112131415161718191A1B1C1D1E1F";

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.jsonc" },
      miniflare: {
        bindings: { TAG_MASTER_V0: TEST_MASTER, ADMIN_TOKEN: "test-admin-token" },
      },
    }),
  ],
});
