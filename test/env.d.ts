import type { applyD1Migrations } from "cloudflare:test";

// Adds the test-only binding to the Env type that `wrangler types` generates.
declare global {
  namespace Cloudflare {
    interface Env {
      TEST_MIGRATIONS: Parameters<typeof applyD1Migrations>[1];
    }
  }
}
