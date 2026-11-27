# Phase 1: Tag Identity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A deployed demo where the simulator produces a signed tag link, a phone scans it, and the server verifies it exactly as it will verify a real NTAG 424 DNA chip.

**Architecture:** One TypeScript program on Cloudflare Workers, using Hono for routes and server-rendered HTML, and D1 (SQLite) for the tag registry and tap passes. The tag math is pure functions checked against published vectors. A simulator page plays the role of the chip.

**Tech Stack:** TypeScript, Cloudflare Workers, Wrangler 4, Hono 4, D1, Vitest 5 with `@cloudflare/vitest-plugin`, `uqr` for QR codes.

**Verified:** On 2026-11-26 every code block in this plan was extracted into a throwaway folder outside the repository and run with the versions listed in Task 1. All tests passed, the type check passed, and the local server served the simulator flow. Nothing from that run is in the repository.

**Spec:** [Stage 0 demo design](../specs/2026-11-26-stage-0-demo-design.md), sections 4, 5, 11 and Appendix A. Where this plan and the spec disagree, the spec wins and the plan must be corrected.

## Global Constraints

- **The founder reviews and steers and is new to git.** Explain each git command in one or two plain sentences the first time it is used in conversation with the founder.
- **No em dashes** in any text a user can see: page copy, error messages, emails.
- **Secrets never enter the conversation.** Never print, read back or commit `.dev.vars`, `TAG_MASTER_V0` or `ADMIN_TOKEN`. Commands that create secrets write them straight to a file or to Cloudflare.
- **Frozen vectors.** The expected values in `test/cmac.test.ts`, `test/sun.test.ts` and `test/keys.test.ts` come from spec Appendix A. Never edit an expected value to make a test pass. A failing vector means the implementation is wrong.
- **Dependencies are limited** to `hono` and `uqr` at runtime, and `wrangler`, `typescript`, `vitest` and `@cloudflare/vitest-plugin` for development. Adding any other package needs the founder's approval.
- **Every task ends with all tests passing and a commit.** Run `npm test` before every commit.
- **Outward-facing actions need the founder's yes at the time:** signing in to Cloudflare, creating a database, deploying, and creating a GitHub repository. Approval of this plan is not that yes.
- **If a tool rejects configuration given here** because its current version differs, follow the tool's error message and current documentation, make the smallest change that works, and record the change in this file in the same commit.
- **Simulated tag UIDs start with `FF`.** Real NXP chips start with `04`, so the two can never collide.
- Work on a branch named `phase-1-tag-identity`, created from `main` before Task 1.

## File Structure

| File | Responsibility |
|---|---|
| `package.json`, `tsconfig.json`, `wrangler.jsonc`, `vitest.config.ts` | Project and tool configuration |
| `.dev.vars.example` | Shows which local secrets exist, with no real values |
| `public/app.css` | The one stylesheet |
| `migrations/0001_tags.sql` | Tables: `tags`, `sim_tags`, `tap_passes` |
| `src/index.tsx` | Assembles the app: shared middleware, home page, route groups |
| `src/env.ts` | The types of the bindings and settings |
| `src/bytes.ts` | Hex conversion, byte joining, constant-time compare, random tokens, SHA-256 |
| `src/pages/layout.tsx` | The HTML shell every page uses |
| `src/tags/cmac.ts` | AES-CMAC (RFC 4493) |
| `src/tags/sun.ts` | The chip's signature: expected MAC and verification |
| `src/tags/link.ts` | Parse and format tag links |
| `src/tags/keys.ts` | Key derivation version 1, and where masters live |
| `src/tags/registry.ts` | Read and register tags, accept a counter atomically |
| `src/tags/pass.ts` | Issue and read tap passes |
| `src/tags/routes.tsx` | `GET /1/:uid` and the temporary tag status page |
| `src/tags/simulator.tsx` | Simulated chips and the `/sim` pages |
| `test/*.test.ts` | One test file per source file above |
| `test/apply-migrations.ts`, `test/env.d.ts` | Test setup |
| `docs/measurements.md` | Processor time measured on the deployed demo |

Code blocks below that carry `file=...` are the complete contents of that file at that point in the plan.

---

### Task 1: Project skeleton with one passing test

**Files:**
- Create: `package.json`, `tsconfig.json`, `wrangler.jsonc`, `vitest.config.ts`, `.dev.vars.example`, `public/app.css`, `src/env.ts`, `src/pages/layout.tsx`, `src/index.tsx`, `test/home.test.ts`, `README.md`
- Generated: `worker-configuration.d.ts`, `package-lock.json`, `.dev.vars` (not committed)

**Interfaces:**
- Produces: `Bindings` and `AppEnv` types from `src/env.ts`; `Layout({ title, children })` from `src/pages/layout.tsx`; the default export `app` (a Hono app) from `src/index.tsx`. Tests call `app.request(url, init, env)`.

- [ ] **Step 1: Create the branch**

```bash
git switch -c phase-1-tag-identity
```

Plain words for the founder: a branch is a separate line of work. Changes made here stay off `main` until they are finished and merged.

- [ ] **Step 2: Create `package.json`**

```json file=package.json
{
  "name": "tap",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "wrangler dev",
    "test": "vitest run",
    "typecheck": "tsc --noEmit",
    "types": "wrangler types",
    "deploy:demo": "wrangler deploy --env demo"
  }
}
```

- [ ] **Step 3: Install the libraries**

```bash
npm install hono uqr
```

```bash
npm install -D wrangler typescript vitest @cloudflare/vitest-plugin
```

Expected: both finish without errors and create `package-lock.json` and `node_modules/`. Versions at the time of writing: hono 4.13, uqr 0.1, wrangler 4.168, typescript 7.0, vitest 5.1, @cloudflare/vitest-plugin 1.9.

Do not pin `vitest@^4.1.0` as Cloudflare's page suggests. With npm 10.9 that command fails with "Cannot read properties of null (reading 'edgesOut')". The plugin supports Vitest 5.

- [ ] **Step 4: Create the configuration files**

```jsonc file=wrangler.jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  // The deployed demo is named "tap-demo": this name plus the "demo" environment.
  "name": "tap",
  "main": "src/index.tsx",
  "compatibility_date": "2026-11-26",
  "observability": { "enabled": true },
  "assets": { "directory": "./public" },
  "vars": {
    "ENV": "local",
    "TAP_PASS_MINUTES": "30"
  },
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "tap-local",
      "database_id": "00000000-0000-0000-0000-000000000000",
      "migrations_dir": "migrations"
    }
  ],
  "ratelimits": [
    { "name": "TAP_LIMITER", "namespace_id": "1001", "simple": { "limit": 30, "period": 60 } }
  ]
}
```

```jsonc file=tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "moduleResolution": "bundler",
    "lib": ["ES2022"],
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "jsx": "react-jsx",
    "jsxImportSource": "hono/jsx",
    "types": ["@cloudflare/vitest-plugin/types"]
  },
  "include": ["src", "test", "worker-configuration.d.ts"]
}
```

```ts file=vitest.config.ts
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
```

```text file=.dev.vars.example
# Local secrets. Create the real file with the command in the README.
# The real file is named .dev.vars and is never committed.
TAG_MASTER_V0=<64 hex characters>
ADMIN_TOKEN=<32 hex characters>
```

- [ ] **Step 5: Create the local secrets without displaying them**

```bash
printf 'TAG_MASTER_V0=%s\nADMIN_TOKEN=%s\n' "$(openssl rand -hex 32)" "$(openssl rand -hex 16)" > .dev.vars
```

Then confirm git ignores the file:

```bash
git check-ignore .dev.vars
```

Expected: prints `.dev.vars`. If it prints nothing, stop and fix `.gitignore` before going on.

- [ ] **Step 6: Create the shared types, layout and stylesheet**

```ts file=src/env.ts
/** Everything the program receives from its environment (spec section 4.5). */
export type Bindings = {
  DB: D1Database;
  TAP_LIMITER: RateLimit;
  ENV: "local" | "demo" | "production";
  TAP_PASS_MINUTES: string;
  /** Optional. When unset, tag links use the address the request came in on. */
  TAG_LINK_BASE?: string;
  TAG_MASTER_V0?: string;
  ADMIN_TOKEN?: string;
};

export type AppEnv = { Bindings: Bindings };
```

```tsx file=src/pages/layout.tsx
import { html } from "hono/html";
import type { Child } from "hono/jsx";

/** The HTML shell every page uses. */
export function Layout(props: { title: string; children?: Child }) {
  return html`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${props.title}</title>
    <link rel="stylesheet" href="/app.css" />
  </head>
  <body>
    <main>${props.children}</main>
  </body>
</html>`;
}
```

```css file=public/app.css
:root { color-scheme: light dark; }
body { margin: 0; font: 17px/1.5 system-ui, sans-serif; }
main { max-width: 34rem; margin: 0 auto; padding: 1.25rem; }
h1 { font-size: 1.5rem; line-height: 1.25; }
button, .button {
  display: inline-block; font: inherit; padding: 0.75rem 1.1rem;
  border: 1px solid; border-radius: 0.6rem; background: none;
  color: inherit; text-decoration: none; cursor: pointer;
}
input { font: inherit; padding: 0.6rem; width: 100%; box-sizing: border-box; }
table { border-collapse: collapse; width: 100%; }
td, th { text-align: left; padding: 0.4rem 0.5rem 0.4rem 0; vertical-align: middle; }
.ok { color: #0a7d32; }
.warn { color: #a15c00; }
.qr svg { width: 100%; max-width: 20rem; height: auto; background: #fff; }
.link { overflow-wrap: anywhere; font-family: ui-monospace, monospace; font-size: 0.85rem; }
```

- [ ] **Step 7: Write the failing test**

In tests, `env` from `cloudflare:workers` holds the bindings declared in `wrangler.jsonc`, plus the test values set in `vitest.config.ts`.

```ts file=test/home.test.ts
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import app from "../src/index";

describe("home page", () => {
  it("renders with security headers and no caching", async () => {
    const res = await app.request("http://localhost/", {}, env);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("Home systems demo");
    expect(res.headers.get("content-security-policy")).toContain("default-src 'self'");
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("redirects plain HTTP to HTTPS outside local", async () => {
    const res = await app.request("http://example.com/", {}, { ...env, ENV: "demo" });
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe("https://example.com/");
  });
});
```

- [ ] **Step 8: Run the test to verify it fails**

Run: `npm test`
Expected: FAIL, because `../src/index` does not exist.

- [ ] **Step 9: Write the app**

```tsx file=src/index.tsx
import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnv } from "./env";
import { Layout } from "./pages/layout";

const app = new Hono<AppEnv>();

// Deployed environments are HTTPS only.
app.use(async (c, next) => {
  const url = new URL(c.req.url);
  if (c.env.ENV !== "local" && url.protocol === "http:") {
    url.protocol = "https:";
    return c.redirect(url.toString(), 301);
  }
  await next();
});

// Spec section 11: only our own scripts and styles, no framing, no referrer, HSTS.
app.use(
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", "data:"],
      frameAncestors: ["'none'"],
    },
  }),
);

// Requests that change something must come from our own address.
app.use(csrf());

// Every page is personal or short lived, so nothing is cached.
app.use(async (c, next) => {
  await next();
  c.header("Cache-Control", "no-store");
});

app.get("/", (c) =>
  c.html(
    <Layout title="Home systems demo">
      <h1>Home systems demo</h1>
      <p>Tap a tag or scan its code to open a system.</p>
    </Layout>,
  ),
);

export default app;
```

- [ ] **Step 10: Run the test to verify it passes**

Run: `npm test`
Expected: PASS, 2 tests.

- [ ] **Step 11: Generate types and check them**

```bash
npm run types
```

```bash
npm run typecheck
```

Expected: `npm run types` writes `worker-configuration.d.ts`, which describes the bindings and settings as a type named `Env`. `npm run typecheck` prints nothing and exits 0. Re-run `npm run types` whenever `wrangler.jsonc` changes.

- [ ] **Step 12: Run it locally**

Run: `npm run dev`
Expected: Wrangler prints a local address, normally `http://localhost:8787`. Opening it in a browser shows "Home systems demo". Stop it with Ctrl+C.

- [ ] **Step 13: Write the README**

````markdown file=README.md
# Home systems demo

A tag on a home system opens that system's record. This repository holds the Stage 0 demo.

- Design: [docs/superpowers/specs/2026-11-26-stage-0-demo-design.md](docs/superpowers/specs/2026-11-26-stage-0-demo-design.md)
- Roadmap: [docs/superpowers/plans/2026-11-26-stage-0-roadmap.md](docs/superpowers/plans/2026-11-26-stage-0-roadmap.md)

## Everyday commands

| Command | What it does |
|---|---|
| `npm install` | Downloads the libraries after a fresh copy of the repository |
| `npm test` | Runs every test |
| `npm run dev` | Runs the app on this computer at http://localhost:8787 |
| `npm run typecheck` | Checks the code for type mistakes |
| `npm run deploy:demo` | Publishes the demo to Cloudflare |

## Local secrets

Local runs need a file named `.dev.vars`, which git ignores. Create it once:

```bash
printf 'TAG_MASTER_V0=%s\nADMIN_TOKEN=%s\n' "$(openssl rand -hex 32)" "$(openssl rand -hex 16)" > .dev.vars
```

`ADMIN_TOKEN` unlocks the tag simulator at `/sim`. Open `.dev.vars` in an editor to read it.
````

- [ ] **Step 14: Commit**

```bash
git add package.json package-lock.json tsconfig.json wrangler.jsonc vitest.config.ts worker-configuration.d.ts .dev.vars.example public src test README.md
git commit -m "Add project skeleton with home page and first test"
```

---

### Task 2: Byte helpers

**Files:**
- Create: `src/bytes.ts`
- Test: `test/bytes.test.ts`

**Interfaces:**
- Produces: `hexToBytes(hex: string): Uint8Array`, `bytesToHex(bytes: Uint8Array): string` (uppercase), `concatBytes(...parts: Uint8Array[]): Uint8Array`, `timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean`, `randomToken(): string` (64 hex characters), `sha256Hex(text: string): Promise<string>` (uppercase).

- [ ] **Step 1: Write the failing test**

```ts file=test/bytes.test.ts
import { describe, expect, it } from "vitest";
import { bytesToHex, concatBytes, hexToBytes, randomToken, sha256Hex, timingSafeEqual } from "../src/bytes";

describe("bytes", () => {
  it("converts hex to bytes and back, in uppercase", () => {
    expect(Array.from(hexToBytes("00ff10"))).toEqual([0, 255, 16]);
    expect(bytesToHex(new Uint8Array([0, 255, 16]))).toBe("00FF10");
  });

  it("rejects hex that is odd length or not hex", () => {
    expect(() => hexToBytes("ABC")).toThrow();
    expect(() => hexToBytes("ZZ")).toThrow();
  });

  it("joins byte arrays in order", () => {
    expect(bytesToHex(concatBytes(hexToBytes("01"), hexToBytes(""), hexToBytes("0203")))).toBe("010203");
  });

  it("compares in constant time and treats different lengths as different", () => {
    expect(timingSafeEqual(hexToBytes("0102"), hexToBytes("0102"))).toBe(true);
    expect(timingSafeEqual(hexToBytes("0102"), hexToBytes("0103"))).toBe(false);
    expect(timingSafeEqual(hexToBytes("0102"), hexToBytes("01"))).toBe(false);
  });

  it("makes 32-byte random tokens that differ each time", () => {
    const a = randomToken();
    expect(a).toMatch(/^[0-9A-F]{64}$/);
    expect(randomToken()).not.toBe(a);
  });

  it("hashes text with SHA-256", async () => {
    expect(await sha256Hex("abc")).toBe("BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD");
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- test/bytes.test.ts`
Expected: FAIL, because `../src/bytes` does not exist.

- [ ] **Step 3: Write the implementation**

```ts file=src/bytes.ts
export function hexToBytes(hex: string): Uint8Array {
  if (hex.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(hex)) throw new Error("invalid hex");
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}

export function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** Constant time for equal lengths. Lengths themselves are not secret anywhere this is used. */
export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.byteLength !== b.byteLength) return false;
  return crypto.subtle.timingSafeEqual(a, b);
}

/** 32 random bytes as 64 hex characters. Used for cookies that act as secrets. */
export function randomToken(): string {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
}

export async function sha256Hex(text: string): Promise<string> {
  return bytesToHex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))));
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- test/bytes.test.ts`
Expected: PASS, 6 tests.

- [ ] **Step 5: Commit**

```bash
git add src/bytes.ts test/bytes.test.ts
git commit -m "Add byte helpers"
```

---

### Task 3: AES-CMAC

**Files:**
- Create: `src/tags/cmac.ts`
- Test: `test/cmac.test.ts`

**Interfaces:**
- Consumes: `hexToBytes`, `bytesToHex` from `src/bytes.ts`.
- Produces: `aesCmac(key: Uint8Array, message: Uint8Array): Promise<Uint8Array>`. The key is 16 bytes. The result is 16 bytes.

- [ ] **Step 1: Write the failing test**

```ts file=test/cmac.test.ts
import { describe, expect, it } from "vitest";
import { bytesToHex, hexToBytes } from "../src/bytes";
import { aesCmac } from "../src/tags/cmac";

// RFC 4493 section 4 test vectors. Spec Appendix A.1. Never edit the expected values.
const KEY = hexToBytes("2B7E151628AED2A6ABF7158809CF4F3C");

describe("aesCmac", () => {
  it("handles an empty message", async () => {
    expect(bytesToHex(await aesCmac(KEY, new Uint8Array(0)))).toBe("BB1D6929E95937287FA37D129B756746");
  });

  it("handles exactly one block", async () => {
    const message = hexToBytes("6BC1BEE22E409F96E93D7E117393172A");
    expect(bytesToHex(await aesCmac(KEY, message))).toBe("070A16B46B4D4144F79BDD9DD04A287C");
  });

  it("handles a message that is not a whole number of blocks", async () => {
    const message = hexToBytes(
      "6BC1BEE22E409F96E93D7E117393172AAE2D8A571E03AC9C9EB76FAC45AF8E5130C81C46A35CE411",
    );
    expect(bytesToHex(await aesCmac(KEY, message))).toBe("DFA66747DE9AE63030CA32611497C827");
  });

  it("handles several whole blocks", async () => {
    const message = hexToBytes(
      "6BC1BEE22E409F96E93D7E117393172AAE2D8A571E03AC9C9EB76FAC45AF8E51" +
        "30C81C46A35CE411E5FBC1191A0A52EFF69F2445DF4F9B17AD2B417BE66C3710",
    );
    expect(bytesToHex(await aesCmac(KEY, message))).toBe("51F0BEBF7E3B9D92FC49741779363CFE");
  });

  it("rejects a key that is not 16 bytes", async () => {
    await expect(aesCmac(new Uint8Array(15), new Uint8Array(0))).rejects.toThrow();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- test/cmac.test.ts`
Expected: FAIL, because `../src/tags/cmac` does not exist.

- [ ] **Step 3: Write the implementation**

```ts file=src/tags/cmac.ts
// AES-CMAC as defined in RFC 4493, built on the platform's AES-CBC.

const BLOCK = 16;

/** AES-CBC with a zero IV over whole blocks. The platform appends a padding block, which is dropped. */
async function cbcEncrypt(key: CryptoKey, data: Uint8Array): Promise<Uint8Array> {
  const out = await crypto.subtle.encrypt({ name: "AES-CBC", iv: new Uint8Array(BLOCK) }, key, data);
  return new Uint8Array(out).subarray(0, data.length);
}

/** Doubling in GF(2^128), used to make the two subkeys. */
function double(block: Uint8Array): Uint8Array {
  const out = new Uint8Array(BLOCK);
  let carry = 0;
  for (let i = BLOCK - 1; i >= 0; i--) {
    out[i] = ((block[i] << 1) & 0xff) | carry;
    carry = block[i] >> 7;
  }
  if (block[0] & 0x80) out[BLOCK - 1] ^= 0x87;
  return out;
}

export async function aesCmac(keyBytes: Uint8Array, message: Uint8Array): Promise<Uint8Array> {
  if (keyBytes.length !== BLOCK) throw new Error("AES-CMAC key must be 16 bytes");
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "AES-CBC" }, false, ["encrypt"]);

  const k1 = double(await cbcEncrypt(key, new Uint8Array(BLOCK)));
  const k2 = double(k1);

  const blocks = Math.max(1, Math.ceil(message.length / BLOCK));
  const complete = message.length > 0 && message.length % BLOCK === 0;
  const padded = new Uint8Array(blocks * BLOCK);
  padded.set(message);
  if (!complete) padded[message.length] = 0x80;

  const last = (blocks - 1) * BLOCK;
  const subkey = complete ? k1 : k2;
  for (let i = 0; i < BLOCK; i++) padded[last + i] ^= subkey[i];

  // CBC-MAC with a zero IV is CBC encryption. The MAC is the last ciphertext block.
  const cipher = await cbcEncrypt(key, padded);
  return cipher.slice(last, last + BLOCK);
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- test/cmac.test.ts`
Expected: PASS, 5 tests.

- [ ] **Step 5: Commit**

```bash
git add src/tags/cmac.ts test/cmac.test.ts
git commit -m "Add AES-CMAC checked against RFC 4493 vectors"
```

---

### Task 4: The chip's signature

**Files:**
- Create: `src/tags/sun.ts`
- Test: `test/sun.test.ts`

**Interfaces:**
- Consumes: `aesCmac` from `src/tags/cmac.ts`; `concatBytes`, `hexToBytes`, `timingSafeEqual` from `src/bytes.ts`.
- Produces:
  - `expectedMac(slot1Key: Uint8Array, uid: Uint8Array, counter: number): Promise<Uint8Array>` returns the 8-byte MAC a chip would emit. `uid` is 7 bytes. `counter` is the integer value, 0 to 16777215.
  - `verifyMac(slot1Key: Uint8Array, uid: Uint8Array, counter: number, mac: Uint8Array): Promise<boolean>`.

- [ ] **Step 1: Write the failing test**

```ts file=test/sun.test.ts
import { describe, expect, it } from "vitest";
import { bytesToHex, hexToBytes } from "../src/bytes";
import { expectedMac, verifyMac } from "../src/tags/sun";

// Spec Appendix A.2. Never edit the expected values.
const ZERO_KEY = new Uint8Array(16);

describe("expectedMac", () => {
  it("matches NXP AN12196 tables 2 and 4 (zero key, counter 61)", async () => {
    const mac = await expectedMac(ZERO_KEY, hexToBytes("04DE5F1EACC040"), 61);
    expect(bytesToHex(mac)).toBe("94EED9EE65337086");
  });

  it("matches the community plain-mode vector (zero key, counter 6)", async () => {
    const mac = await expectedMac(ZERO_KEY, hexToBytes("041E3C8A2D6B80"), 6);
    expect(bytesToHex(mac)).toBe("4B00064004B0B3D3");
  });

  it("matches the spec's end-to-end example (derived key, counter 1)", async () => {
    const key = hexToBytes("C4C23121B19AF6FB773C1BD5409085C6");
    const mac = await expectedMac(key, hexToBytes("04DE5F1EACC040"), 1);
    expect(bytesToHex(mac)).toBe("1F143124FB896916");
  });

  it("rejects a UID that is not 7 bytes and a counter out of range", async () => {
    await expect(expectedMac(ZERO_KEY, hexToBytes("04DE5F1EACC0"), 1)).rejects.toThrow();
    await expect(expectedMac(ZERO_KEY, hexToBytes("04DE5F1EACC040"), -1)).rejects.toThrow();
    await expect(expectedMac(ZERO_KEY, hexToBytes("04DE5F1EACC040"), 0x1000000)).rejects.toThrow();
  });
});

describe("verifyMac", () => {
  const uid = hexToBytes("04DE5F1EACC040");

  it("accepts the right MAC", async () => {
    expect(await verifyMac(ZERO_KEY, uid, 61, hexToBytes("94EED9EE65337086"))).toBe(true);
  });

  it("rejects a MAC with one bit changed", async () => {
    expect(await verifyMac(ZERO_KEY, uid, 61, hexToBytes("94EED9EE65337087"))).toBe(false);
  });

  it("rejects the right MAC for a different counter", async () => {
    expect(await verifyMac(ZERO_KEY, uid, 62, hexToBytes("94EED9EE65337086"))).toBe(false);
  });

  it("rejects a MAC of the wrong length", async () => {
    expect(await verifyMac(ZERO_KEY, uid, 61, hexToBytes("94EED9EE653370"))).toBe(false);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- test/sun.test.ts`
Expected: FAIL, because `../src/tags/sun` does not exist.

- [ ] **Step 3: Write the implementation**

```ts file=src/tags/sun.ts
// The signature an NTAG 424 DNA chip adds to its link (spec section 5.3, steps 3 to 7).

import { concatBytes, hexToBytes, timingSafeEqual } from "../bytes";
import { aesCmac } from "./cmac";

const SV2_PREFIX = hexToBytes("3CC300010080");

export async function expectedMac(slot1Key: Uint8Array, uid: Uint8Array, counter: number): Promise<Uint8Array> {
  if (uid.length !== 7) throw new Error("UID must be 7 bytes");
  if (!Number.isInteger(counter) || counter < 0 || counter > 0xffffff) throw new Error("counter out of range");

  // The link shows the counter most significant byte first. The chip signs it least significant byte first.
  const counterLsbFirst = new Uint8Array([counter & 0xff, (counter >> 8) & 0xff, (counter >> 16) & 0xff]);
  const sv2 = concatBytes(SV2_PREFIX, uid, counterLsbFirst);

  const sessionKey = await aesCmac(slot1Key, sv2);
  const full = await aesCmac(sessionKey, new Uint8Array(0));

  // The chip keeps every second byte, starting with the second.
  return Uint8Array.from([1, 3, 5, 7, 9, 11, 13, 15], (i) => full[i]);
}

export async function verifyMac(
  slot1Key: Uint8Array,
  uid: Uint8Array,
  counter: number,
  mac: Uint8Array,
): Promise<boolean> {
  return timingSafeEqual(await expectedMac(slot1Key, uid, counter), mac);
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- test/sun.test.ts`
Expected: PASS, 8 tests.

- [ ] **Step 5: Commit**

```bash
git add src/tags/sun.ts test/sun.test.ts
git commit -m "Add tap signature math checked against NXP and community vectors"
```

---

### Task 5: Tag links

**Files:**
- Create: `src/tags/link.ts`
- Test: `test/link.test.ts`

**Interfaces:**
- Produces:
  - `type TagLink = { uid: string; counter?: number; mac?: string }`. `uid` and `mac` are uppercase hex. `counter` and `mac` are either both present (an NFC link) or both absent (a QR link).
  - `parseTagLink(uidParam: string, query: URLSearchParams): TagLink | null`. Returns `null` when the UID is not 14 hex characters.
  - `formatTagLink(base: string, uid: string, counter?: number, mac?: string): string`.

- [ ] **Step 1: Write the failing test**

```ts file=test/link.test.ts
import { describe, expect, it } from "vitest";
import { formatTagLink, parseTagLink } from "../src/tags/link";

const q = (s: string) => new URLSearchParams(s);

describe("parseTagLink (spec section 5.1)", () => {
  it("reads an NFC link", () => {
    expect(parseTagLink("04DE5F1EACC040", q("c=00003D&m=94EED9EE65337086"))).toEqual({
      uid: "04DE5F1EACC040",
      counter: 61,
      mac: "94EED9EE65337086",
    });
  });

  it("accepts lowercase and normalizes to uppercase", () => {
    expect(parseTagLink("04de5f1eacc040", q("c=00003d&m=94eed9ee65337086"))).toEqual({
      uid: "04DE5F1EACC040",
      counter: 61,
      mac: "94EED9EE65337086",
    });
  });

  it("reads a QR link, which has no counter or MAC", () => {
    expect(parseTagLink("04DE5F1EACC040", q(""))).toEqual({ uid: "04DE5F1EACC040" });
  });

  it("treats a malformed or partial signature as a QR link", () => {
    expect(parseTagLink("04DE5F1EACC040", q("c=3D&m=94EED9EE65337086"))).toEqual({ uid: "04DE5F1EACC040" });
    expect(parseTagLink("04DE5F1EACC040", q("c=00003D"))).toEqual({ uid: "04DE5F1EACC040" });
    expect(parseTagLink("04DE5F1EACC040", q("c=00003D&m=XYZ"))).toEqual({ uid: "04DE5F1EACC040" });
  });

  it("ignores unknown parameters", () => {
    expect(parseTagLink("04DE5F1EACC040", q("c=00003D&m=94EED9EE65337086&utm=x"))?.counter).toBe(61);
  });

  it("returns null when the UID is not 14 hex characters", () => {
    expect(parseTagLink("04DE5F1EACC0", q(""))).toBeNull();
    expect(parseTagLink("04DE5F1EACC04G", q(""))).toBeNull();
    expect(parseTagLink("", q(""))).toBeNull();
  });
});

describe("formatTagLink", () => {
  it("formats an NFC link with a six-character counter", () => {
    expect(formatTagLink("https://tags.example", "04DE5F1EACC040", 61, "94EED9EE65337086")).toBe(
      "https://tags.example/1/04DE5F1EACC040?c=00003D&m=94EED9EE65337086",
    );
  });

  it("formats a QR link", () => {
    expect(formatTagLink("https://tags.example/", "04DE5F1EACC040")).toBe("https://tags.example/1/04DE5F1EACC040");
  });

  it("round trips through parseTagLink", () => {
    const url = new URL(formatTagLink("https://tags.example", "FF0000000000AB", 0xabcdef, "0011223344556677"));
    expect(parseTagLink(url.pathname.split("/")[2], url.searchParams)).toEqual({
      uid: "FF0000000000AB",
      counter: 0xabcdef,
      mac: "0011223344556677",
    });
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- test/link.test.ts`
Expected: FAIL, because `../src/tags/link` does not exist.

- [ ] **Step 3: Write the implementation**

```ts file=src/tags/link.ts
// Tag link format version 1 (spec section 5.1):
//   NFC:  {base}/1/{UID}?c={CTR}&m={MAC}
//   QR:   {base}/1/{UID}

export type TagLink = { uid: string; counter?: number; mac?: string };

const UID = /^[0-9A-F]{14}$/;
const COUNTER = /^[0-9A-F]{6}$/;
const MAC = /^[0-9A-F]{16}$/;

/** Returns null when the UID is not well formed. A missing or malformed signature makes it a QR link. */
export function parseTagLink(uidParam: string, query: URLSearchParams): TagLink | null {
  const uid = uidParam.toUpperCase();
  if (!UID.test(uid)) return null;

  const c = query.get("c")?.toUpperCase();
  const m = query.get("m")?.toUpperCase();
  if (c && m && COUNTER.test(c) && MAC.test(m)) return { uid, counter: parseInt(c, 16), mac: m };
  return { uid };
}

export function formatTagLink(base: string, uid: string, counter?: number, mac?: string): string {
  const path = `${base.replace(/\/$/, "")}/1/${uid}`;
  if (counter === undefined || mac === undefined) return path;
  return `${path}?c=${counter.toString(16).toUpperCase().padStart(6, "0")}&m=${mac}`;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- test/link.test.ts`
Expected: PASS, 9 tests.

- [ ] **Step 5: Commit**

```bash
git add src/tags/link.ts test/link.test.ts
git commit -m "Add tag link parsing and formatting"
```

---

### Task 6: Key derivation

**Files:**
- Create: `src/tags/keys.ts`
- Test: `test/keys.test.ts`

**Interfaces:**
- Consumes: `concatBytes`, `hexToBytes` from `src/bytes.ts`; `Bindings` from `src/env.ts`.
- Produces:
  - `tagKeyFromMaster(master: Uint8Array, keyVersion: number, uid: Uint8Array, slot: number): Promise<Uint8Array>`. Pure. Returns 16 bytes.
  - `deriveTagKey(env: Pick<Bindings, "ENV" | "TAG_MASTER_V0">, keyVersion: number, uid: Uint8Array, slot: number): Promise<Uint8Array>`. The only way the rest of the code gets a tag key.

- [ ] **Step 1: Write the failing test**

```ts file=test/keys.test.ts
import { describe, expect, it } from "vitest";
import { bytesToHex, hexToBytes } from "../src/bytes";
import { deriveTagKey, tagKeyFromMaster } from "../src/tags/keys";

// Spec Appendix A.3. These values are frozen. Once real tags exist, changing any of them
// means shipped tags stop verifying. Never edit the expected values.
const MASTER_HEX = "000102030405060708090A0B0C0D0E0F101112131415161718191A1B1C1D1E1F";
const MASTER = hexToBytes(MASTER_HEX);

describe("tagKeyFromMaster (key derivation version 1)", () => {
  it.each([
    [0, "04DE5F1EACC040", 0, "E351093DB682FBC8FCA7DC80B6378C15"],
    [0, "04DE5F1EACC040", 1, "C4C23121B19AF6FB773C1BD5409085C6"],
    [1, "04DE5F1EACC040", 1, "4BD8E3EFB6678F9C16C5BB94B5B844FB"],
    [0, "041E3C8A2D6B80", 1, "0ED56691DC938747CEDEC047612696AA"],
  ])("version %i, UID %s, slot %i", async (version, uid, slot, expected) => {
    expect(bytesToHex(await tagKeyFromMaster(MASTER, version, hexToBytes(uid), slot))).toBe(expected);
  });

  it("rejects a bad master, UID, slot or version", async () => {
    const uid = hexToBytes("04DE5F1EACC040");
    await expect(tagKeyFromMaster(new Uint8Array(16), 0, uid, 1)).rejects.toThrow();
    await expect(tagKeyFromMaster(MASTER, 0, hexToBytes("04DE5F"), 1)).rejects.toThrow();
    await expect(tagKeyFromMaster(MASTER, 0, uid, 5)).rejects.toThrow();
    await expect(tagKeyFromMaster(MASTER, 256, uid, 1)).rejects.toThrow();
  });
});

describe("deriveTagKey (spec section 5.6)", () => {
  const uid = hexToBytes("04DE5F1EACC040");

  it("uses the version 0 master outside production", async () => {
    const key = await deriveTagKey({ ENV: "demo", TAG_MASTER_V0: MASTER_HEX }, 0, uid, 1);
    expect(bytesToHex(key)).toBe("C4C23121B19AF6FB773C1BD5409085C6");
  });

  it("refuses key version 0 in production", async () => {
    await expect(deriveTagKey({ ENV: "production", TAG_MASTER_V0: MASTER_HEX }, 0, uid, 1)).rejects.toThrow(
      /production/,
    );
  });

  it("fails clearly when the master is not set", async () => {
    await expect(deriveTagKey({ ENV: "local" }, 0, uid, 1)).rejects.toThrow(/TAG_MASTER_V0/);
  });

  it("fails for a key version it does not know", async () => {
    await expect(deriveTagKey({ ENV: "local", TAG_MASTER_V0: MASTER_HEX }, 7, uid, 1)).rejects.toThrow(/version 7/);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- test/keys.test.ts`
Expected: FAIL, because `../src/tags/keys` does not exist.

- [ ] **Step 3: Write the implementation**

```ts file=src/tags/keys.ts
// Per-tag keys (spec sections 5.5 and 5.6).

import { concatBytes, hexToBytes } from "../bytes";
import type { Bindings } from "../env";

const LABEL = new TextEncoder().encode("tagkey");

/**
 * Key derivation version 1:
 *   message = "tagkey" || 0x00 || keyVersion || UID (7 bytes) || slot
 *   key     = first 16 bytes of HMAC-SHA256(master, message)
 */
export async function tagKeyFromMaster(
  master: Uint8Array,
  keyVersion: number,
  uid: Uint8Array,
  slot: number,
): Promise<Uint8Array> {
  if (master.length !== 32) throw new Error("master must be 32 bytes");
  if (uid.length !== 7) throw new Error("UID must be 7 bytes");
  if (!Number.isInteger(slot) || slot < 0 || slot > 4) throw new Error("slot must be 0 to 4");
  if (!Number.isInteger(keyVersion) || keyVersion < 0 || keyVersion > 255) {
    throw new Error("key version must be 0 to 255");
  }

  const message = concatBytes(LABEL, new Uint8Array([0x00, keyVersion]), uid, new Uint8Array([slot]));
  const key = await crypto.subtle.importKey("raw", master, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, message)).slice(0, 16);
}

/**
 * The one place that knows where each master lives. It returns a promise so that a call to a
 * managed key service can replace the local computation for later key versions.
 */
export async function deriveTagKey(
  env: Pick<Bindings, "ENV" | "TAG_MASTER_V0">,
  keyVersion: number,
  uid: Uint8Array,
  slot: number,
): Promise<Uint8Array> {
  if (keyVersion === 0) {
    if (env.ENV === "production") throw new Error("key version 0 is refused in production");
    if (!env.TAG_MASTER_V0) throw new Error("TAG_MASTER_V0 is not set");
    return tagKeyFromMaster(hexToBytes(env.TAG_MASTER_V0), 0, uid, slot);
  }
  throw new Error(`unknown key version ${keyVersion}`);
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- test/keys.test.ts`
Expected: PASS, 9 tests.

- [ ] **Step 5: Commit**

```bash
git add src/tags/keys.ts test/keys.test.ts
git commit -m "Add key derivation version 1 with frozen vectors"
```

---

### Task 7: Database tables and the tag registry

**Files:**
- Create: `migrations/0001_tags.sql`, `src/tags/registry.ts`, `test/apply-migrations.ts`, `test/env.d.ts`
- Modify: `vitest.config.ts`
- Test: `test/registry.test.ts`

**Interfaces:**
- Produces:
  - `type Tag = { uid: string; key_version: number; source: "simulated" | "hand" | "factory"; status: "blank" | "active" | "retired"; last_counter: number; thing_id: string | null; created_at: number }`
  - `getTag(db: D1Database, uid: string): Promise<Tag | null>`
  - `registerTag(db: D1Database, uid: string, keyVersion: number, source: Tag["source"]): Promise<void>`
  - `acceptCounter(db: D1Database, uid: string, counter: number): Promise<boolean>`. True only if `counter` is higher than every counter accepted before for that tag. It records the counter in the same statement.

- [ ] **Step 1: Write the migration**

A migration is a numbered SQL file that changes the database's structure. They are applied in order and never edited after they have been applied to a deployed database.

```sql file=migrations/0001_tags.sql
-- The tag registry (spec sections 5 and 6).
CREATE TABLE tags (
  uid TEXT PRIMARY KEY CHECK (length(uid) = 14),
  key_version INTEGER NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('simulated', 'hand', 'factory')),
  status TEXT NOT NULL DEFAULT 'blank' CHECK (status IN ('blank', 'active', 'retired')),
  last_counter INTEGER NOT NULL DEFAULT 0,
  thing_id TEXT,
  created_at INTEGER NOT NULL
);

-- A simulated chip's own read counter. Kept apart from tags.last_counter on purpose:
-- one is what the chip has counted, the other is what the server has accepted.
CREATE TABLE sim_tags (
  uid TEXT PRIMARY KEY REFERENCES tags (uid),
  counter INTEGER NOT NULL DEFAULT 0
);

-- Tap passes (spec section 5.7). Only the hash of the cookie token is stored.
CREATE TABLE tap_passes (
  token_hash TEXT PRIMARY KEY,
  tag_uid TEXT NOT NULL REFERENCES tags (uid),
  counter INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
```

- [ ] **Step 2: Make tests apply migrations**

```ts file=vitest.config.ts
import path from "node:path";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// The public test master from spec Appendix A.3. Tests only.
const TEST_MASTER = "000102030405060708090A0B0C0D0E0F101112131415161718191A1B1C1D1E1F";

export default defineConfig({
  plugins: [
    cloudflareTest(async () => {
      const migrations = await readD1Migrations(path.join(import.meta.dirname, "migrations"));
      return {
        wrangler: { configPath: "./wrangler.jsonc" },
        miniflare: {
          bindings: {
            TEST_MIGRATIONS: migrations,
            TAG_MASTER_V0: TEST_MASTER,
            ADMIN_TOKEN: "test-admin-token",
          },
        },
      };
    }),
  ],
  test: {
    setupFiles: ["./test/apply-migrations.ts"],
  },
});
```

```ts file=test/apply-migrations.ts
import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";

// Runs before each test file. Each test file gets its own empty database.
await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
```

```ts file=test/env.d.ts
import type { applyD1Migrations } from "cloudflare:test";

// Adds the test-only binding to the Env type that `wrangler types` generates.
declare global {
  namespace Cloudflare {
    interface Env {
      TEST_MIGRATIONS: Parameters<typeof applyD1Migrations>[1];
    }
  }
}
```

- [ ] **Step 3: Write the failing test**

```ts file=test/registry.test.ts
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { acceptCounter, getTag, registerTag } from "../src/tags/registry";

describe("tag registry", () => {
  it("returns null for a tag it does not know", async () => {
    expect(await getTag(env.DB, "FF000000000001")).toBeNull();
  });

  it("registers a blank tag with counter 0", async () => {
    await registerTag(env.DB, "FF000000000002", 0, "simulated");
    expect(await getTag(env.DB, "FF000000000002")).toMatchObject({
      uid: "FF000000000002",
      key_version: 0,
      source: "simulated",
      status: "blank",
      last_counter: 0,
      thing_id: null,
    });
  });

  it("refuses to register the same tag twice", async () => {
    await registerTag(env.DB, "FF000000000003", 0, "simulated");
    await expect(registerTag(env.DB, "FF000000000003", 0, "simulated")).rejects.toThrow();
  });

  it("refuses a UID that is not 14 characters", async () => {
    await expect(registerTag(env.DB, "FF0000", 0, "simulated")).rejects.toThrow();
  });
});

describe("acceptCounter (spec section 5.3, step 8)", () => {
  it("accepts a first counter and records it", async () => {
    await registerTag(env.DB, "FF000000000010", 0, "simulated");
    expect(await acceptCounter(env.DB, "FF000000000010", 1)).toBe(true);
    expect((await getTag(env.DB, "FF000000000010"))?.last_counter).toBe(1);
  });

  it("rejects the same counter the second time", async () => {
    await registerTag(env.DB, "FF000000000011", 0, "simulated");
    expect(await acceptCounter(env.DB, "FF000000000011", 4)).toBe(true);
    expect(await acceptCounter(env.DB, "FF000000000011", 4)).toBe(false);
  });

  it("rejects a lower counter and keeps the higher one", async () => {
    await registerTag(env.DB, "FF000000000012", 0, "simulated");
    expect(await acceptCounter(env.DB, "FF000000000012", 9)).toBe(true);
    expect(await acceptCounter(env.DB, "FF000000000012", 8)).toBe(false);
    expect((await getTag(env.DB, "FF000000000012"))?.last_counter).toBe(9);
  });

  it("accepts a counter that skips ahead", async () => {
    await registerTag(env.DB, "FF000000000013", 0, "simulated");
    expect(await acceptCounter(env.DB, "FF000000000013", 2)).toBe(true);
    expect(await acceptCounter(env.DB, "FF000000000013", 50)).toBe(true);
  });

  it("rejects counter 0, because a chip's first read is 1", async () => {
    await registerTag(env.DB, "FF000000000014", 0, "simulated");
    expect(await acceptCounter(env.DB, "FF000000000014", 0)).toBe(false);
  });

  it("lets only one of two simultaneous requests with the same counter win", async () => {
    await registerTag(env.DB, "FF000000000015", 0, "simulated");
    const results = await Promise.all([
      acceptCounter(env.DB, "FF000000000015", 5),
      acceptCounter(env.DB, "FF000000000015", 5),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it("returns false for a tag that is not registered", async () => {
    expect(await acceptCounter(env.DB, "FF000000000099", 1)).toBe(false);
  });
});
```

- [ ] **Step 4: Run the test to verify it fails**

Run: `npm test -- test/registry.test.ts`
Expected: FAIL, because `../src/tags/registry` does not exist.

- [ ] **Step 5: Write the implementation**

```ts file=src/tags/registry.ts
// The tag registry: which tags exist, which key scheme each uses, and the last counter accepted.

export type Tag = {
  uid: string;
  key_version: number;
  source: "simulated" | "hand" | "factory";
  status: "blank" | "active" | "retired";
  last_counter: number;
  thing_id: string | null;
  created_at: number;
};

export async function getTag(db: D1Database, uid: string): Promise<Tag | null> {
  return db.prepare("SELECT * FROM tags WHERE uid = ?").bind(uid).first<Tag>();
}

export async function registerTag(
  db: D1Database,
  uid: string,
  keyVersion: number,
  source: Tag["source"],
): Promise<void> {
  await db
    .prepare("INSERT INTO tags (uid, key_version, source, created_at) VALUES (?, ?, ?, ?)")
    .bind(uid, keyVersion, source, Date.now())
    .run();
}

/**
 * True only if this counter is higher than every counter accepted before for the tag.
 * The check and the update are one statement, so two requests carrying the same link
 * cannot both succeed.
 */
export async function acceptCounter(db: D1Database, uid: string, counter: number): Promise<boolean> {
  const result = await db
    .prepare("UPDATE tags SET last_counter = ?1 WHERE uid = ?2 AND last_counter < ?1")
    .bind(counter, uid)
    .run();
  return result.meta.changes === 1;
}
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npm test`
Expected: PASS, every test file, including the 11 tests in `test/registry.test.ts`.

- [ ] **Step 7: Create the local database tables**

```bash
npx wrangler d1 migrations apply DB --local
```

Expected: lists `0001_tags.sql` and reports it applied. This is the database `npm run dev` uses on this computer.

- [ ] **Step 8: Commit**

```bash
git add migrations src/tags/registry.ts test/registry.test.ts test/apply-migrations.ts test/env.d.ts vitest.config.ts
git commit -m "Add tag registry tables and atomic counter check"
```

---

### Task 8: Tap passes and the tap entry route

**Files:**
- Create: `src/tags/pass.ts`, `src/tags/routes.tsx`
- Modify: `src/index.tsx`
- Test: `test/tap.test.ts`

**Interfaces:**
- Consumes: `parseTagLink`, `formatTagLink`; `deriveTagKey`; `verifyMac`, `expectedMac`; `getTag`, `registerTag`, `acceptCounter`; `randomToken`, `sha256Hex`, `hexToBytes`, `bytesToHex`; `Layout`; `AppEnv`.
- Produces:
  - `issueTapPass(c: Context<AppEnv>, tagUid: string, counter: number): Promise<void>` stores a pass and sets the `tap` cookie.
  - `readTapPass(c: Context<AppEnv>, tagUid: string): Promise<TapPass | null>` returns the unexpired pass this request carries for that tag. `type TapPass = { tag_uid: string; counter: number; created_at: number; expires_at: number }`.
  - `tagRoutes`, a Hono app with `GET /1/:uid` and `GET /setup/:uid`.
- Note: `GET /setup/:uid` here is a temporary status page. Phase 2 replaces it with the real setup screen.

- [ ] **Step 1: Write the failing test**

```ts file=test/tap.test.ts
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import app from "../src/index";
import { bytesToHex, hexToBytes } from "../src/bytes";
import { deriveTagKey } from "../src/tags/keys";
import { formatTagLink } from "../src/tags/link";
import { getTag, registerTag } from "../src/tags/registry";
import { expectedMac } from "../src/tags/sun";

const BASE = "http://localhost";
let serial = 0;

/** Registers a fresh blank tag. Each one also gets its own address so rate limits never mix. */
async function newTag(): Promise<{ uid: string; ip: string }> {
  serial += 1;
  const uid = "FF0000000000" + serial.toString(16).toUpperCase().padStart(2, "0");
  await registerTag(env.DB, uid, 0, "simulated");
  return { uid, ip: `10.0.0.${serial}` };
}

async function signedLink(uid: string, counter: number): Promise<string> {
  const key = await deriveTagKey(env, 0, hexToBytes(uid), 1);
  return formatTagLink(BASE, uid, counter, bytesToHex(await expectedMac(key, hexToBytes(uid), counter)));
}

const get = (url: string, ip: string, cookie?: string) =>
  app.request(url, { headers: { "cf-connecting-ip": ip, ...(cookie ? { cookie } : {}) } }, env);

const tapCookie = (res: Response) => res.headers.get("set-cookie")?.match(/tap=[^;]+/)?.[0] ?? null;

describe("GET /1/:uid (spec section 5.4)", () => {
  it("issues a pass for a valid, fresh tap on a blank tag and redirects to setup", async () => {
    const { uid, ip } = await newTag();
    const res = await get(await signedLink(uid, 1), ip);

    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(`/setup/${uid}`);
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toMatch(/tap=[0-9A-F]{64}/);
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);
    expect(setCookie).toMatch(/Max-Age=1800/i);
    expect((await getTag(env.DB, uid))?.last_counter).toBe(1);

    const page = await get(`${BASE}/setup/${uid}`, ip, tapCookie(res)!);
    expect(await page.text()).toContain("Verified tap");
  });

  it("gives no pass when the same link is used twice", async () => {
    const { uid, ip } = await newTag();
    const link = await signedLink(uid, 1);
    expect(tapCookie(await get(link, ip))).not.toBeNull();

    const replay = await get(link, ip);
    expect(replay.status).toBe(302);
    expect(replay.headers.get("location")).toBe(`/setup/${uid}`);
    expect(tapCookie(replay)).toBeNull();
  });

  it("gives no pass for a counter lower than one already accepted", async () => {
    const { uid, ip } = await newTag();
    expect(tapCookie(await get(await signedLink(uid, 7), ip))).not.toBeNull();
    expect(tapCookie(await get(await signedLink(uid, 6), ip))).toBeNull();
  });

  it("accepts a counter that skips ahead", async () => {
    const { uid, ip } = await newTag();
    expect(tapCookie(await get(await signedLink(uid, 1), ip))).not.toBeNull();
    expect(tapCookie(await get(await signedLink(uid, 40), ip))).not.toBeNull();
  });

  it("gives no pass for a wrong signature and does not move the counter", async () => {
    const { uid, ip } = await newTag();
    const res = await get(formatTagLink(BASE, uid, 3, "0000000000000000"), ip);
    expect(res.status).toBe(302);
    expect(tapCookie(res)).toBeNull();
    expect((await getTag(env.DB, uid))?.last_counter).toBe(0);
  });

  it("treats a QR link as a visit with no pass", async () => {
    const { uid, ip } = await newTag();
    const res = await get(formatTagLink(BASE, uid), ip);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(`/setup/${uid}`);
    expect(tapCookie(res)).toBeNull();

    const page = await get(`${BASE}/setup/${uid}`, ip);
    expect(await page.text()).toContain("Not a verified tap");
  });

  it("accepts a lowercase link", async () => {
    const { uid, ip } = await newTag();
    const link = (await signedLink(uid, 1)).replace(uid, uid.toLowerCase());
    expect(tapCookie(await get(link, ip))).not.toBeNull();
  });

  it("shows the neutral card for an unknown, malformed or retired tag", async () => {
    const unknown = await get(`${BASE}/1/FF0000000000EE`, "10.0.1.1");
    expect(unknown.status).toBe(404);
    expect(await unknown.text()).toContain("This tag is not active.");

    expect((await get(`${BASE}/1/not-a-tag`, "10.0.1.2")).status).toBe(404);

    const { uid, ip } = await newTag();
    await env.DB.prepare("UPDATE tags SET status = 'retired' WHERE uid = ?").bind(uid).run();
    expect((await get(await signedLink(uid, 1), ip)).status).toBe(404);
  });

  it("redirects an active tag to its system page", async () => {
    const { uid, ip } = await newTag();
    await env.DB.prepare("UPDATE tags SET status = 'active', thing_id = 'thing-1' WHERE uid = ?").bind(uid).run();
    const res = await get(await signedLink(uid, 1), ip);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/s/thing-1");
    expect(tapCookie(res)).not.toBeNull();
  });

  it("turns away an address that taps far more than 30 times in a minute", async () => {
    const { uid } = await newTag();
    const link = formatTagLink(BASE, uid);
    const statuses: number[] = [];
    for (let i = 0; i < 70; i++) statuses.push((await get(link, "10.9.9.9")).status);

    expect(statuses[0]).toBe(302);
    // The limiter counts in one-minute windows. Even if the run crosses a window edge,
    // at most 60 of 70 requests can pass.
    expect(statuses.filter((status) => status === 429).length).toBeGreaterThanOrEqual(10);

    const blocked = await get(link, "10.9.9.9");
    expect(await blocked.text()).toContain("Too many taps");
  });
});

describe("tap passes (spec section 5.7)", () => {
  it("does not let a pass for one tag verify another", async () => {
    const a = await newTag();
    const b = await newTag();
    const cookie = tapCookie(await get(await signedLink(a.uid, 1), a.ip))!;
    const page = await get(`${BASE}/setup/${b.uid}`, b.ip, cookie);
    expect(await page.text()).toContain("Not a verified tap");
  });

  it("stops working once it has expired", async () => {
    const { uid, ip } = await newTag();
    const cookie = tapCookie(await get(await signedLink(uid, 1), ip))!;
    await env.DB.prepare("UPDATE tap_passes SET expires_at = ? WHERE tag_uid = ?").bind(Date.now() - 1, uid).run();
    const page = await get(`${BASE}/setup/${uid}`, ip, cookie);
    expect(await page.text()).toContain("Not a verified tap");
  });

  it("stores only a hash of the cookie token", async () => {
    const { uid, ip } = await newTag();
    const token = tapCookie(await get(await signedLink(uid, 1), ip))!.slice("tap=".length);
    const row = await env.DB.prepare("SELECT token_hash FROM tap_passes WHERE tag_uid = ?")
      .bind(uid)
      .first<{ token_hash: string }>();
    expect(row?.token_hash).toMatch(/^[0-9A-F]{64}$/);
    expect(row?.token_hash).not.toBe(token);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- test/tap.test.ts`
Expected: FAIL. Every request returns 404 because the routes do not exist yet.

- [ ] **Step 3: Write tap passes**

```ts file=src/tags/pass.ts
// Tap passes (spec section 5.7): short-lived proof, held in a cookie, that this browser
// arrived by a fresh, valid tap on one particular tag.

import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { randomToken, sha256Hex } from "../bytes";
import type { AppEnv } from "../env";

const COOKIE = "tap";

export type TapPass = { tag_uid: string; counter: number; created_at: number; expires_at: number };

export async function issueTapPass(c: Context<AppEnv>, tagUid: string, counter: number): Promise<void> {
  const token = randomToken();
  const minutes = Number(c.env.TAP_PASS_MINUTES) || 30;
  const now = Date.now();

  await c.env.DB.prepare(
    "INSERT INTO tap_passes (token_hash, tag_uid, counter, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
  )
    .bind(await sha256Hex(token), tagUid, counter, now, now + minutes * 60_000)
    .run();

  setCookie(c, COOKIE, token, {
    httpOnly: true,
    secure: c.env.ENV !== "local",
    sameSite: "Lax",
    path: "/",
    maxAge: minutes * 60,
  });
}

/** The unexpired pass this request carries for this tag, or null. */
export async function readTapPass(c: Context<AppEnv>, tagUid: string): Promise<TapPass | null> {
  const token = getCookie(c, COOKIE);
  if (!token) return null;
  return c.env.DB.prepare(
    "SELECT tag_uid, counter, created_at, expires_at FROM tap_passes WHERE token_hash = ? AND tag_uid = ? AND expires_at > ?",
  )
    .bind(await sha256Hex(token), tagUid, Date.now())
    .first<TapPass>();
}
```

- [ ] **Step 4: Write the routes**

```tsx file=src/tags/routes.tsx
// Tap and QR entry (spec section 5.4), plus a temporary status page for blank tags.

import { Hono } from "hono";
import type { Context } from "hono";
import { hexToBytes } from "../bytes";
import type { AppEnv } from "../env";
import { Layout } from "../pages/layout";
import { deriveTagKey } from "./keys";
import { parseTagLink } from "./link";
import { issueTapPass, readTapPass } from "./pass";
import { acceptCounter, getTag } from "./registry";
import { verifyMac } from "./sun";

export const tagRoutes = new Hono<AppEnv>();

function notActive(c: Context<AppEnv>) {
  return c.html(
    <Layout title="Tag not active">
      <h1>This tag is not active.</h1>
    </Layout>,
    404,
  );
}

/** Spec section 11: at most 30 taps a minute from one address. The limit itself is set in wrangler.jsonc. */
async function tapAllowed(c: Context<AppEnv>): Promise<boolean> {
  const address = c.req.header("cf-connecting-ip") ?? "unknown";
  return (await c.env.TAP_LIMITER.limit({ key: address })).success;
}

/** True only for a link whose signature is right and whose counter has not been seen. */
async function isFreshTap(
  c: Context<AppEnv>,
  uid: string,
  keyVersion: number,
  counter: number,
  mac: string,
): Promise<boolean> {
  try {
    const uidBytes = hexToBytes(uid);
    const key = await deriveTagKey(c.env, keyVersion, uidBytes, 1);
    if (!(await verifyMac(key, uidBytes, counter, hexToBytes(mac)))) {
      console.log(JSON.stringify({ event: "tap_bad_signature", uid, counter }));
      return false;
    }
    if (!(await acceptCounter(c.env.DB, uid, counter))) {
      console.log(JSON.stringify({ event: "tap_stale_counter", uid, counter }));
      return false;
    }
    return true;
  } catch (error) {
    console.error(JSON.stringify({ event: "tap_check_failed", uid, message: String(error) }));
    return false;
  }
}

tagRoutes.get("/1/:uid", async (c) => {
  if (!(await tapAllowed(c))) {
    return c.html(
      <Layout title="Too many taps">
        <h1>Too many taps</h1>
        <p>This connection has tapped too many times in a minute. Wait a moment, then tap again.</p>
      </Layout>,
      429,
    );
  }

  const link = parseTagLink(c.req.param("uid"), new URL(c.req.url).searchParams);
  if (!link) return notActive(c);

  const tag = await getTag(c.env.DB, link.uid);
  if (!tag || tag.status === "retired") return notActive(c);

  // A bad or missing signature is never an error. The visit just carries no pass.
  if (link.counter !== undefined && link.mac !== undefined) {
    if (await isFreshTap(c, link.uid, tag.key_version, link.counter, link.mac)) {
      await issueTapPass(c, link.uid, link.counter);
    }
  }

  // Redirecting to a clean address means a reload does not resubmit the signed link.
  const target = tag.status === "active" && tag.thing_id ? `/s/${tag.thing_id}` : `/setup/${link.uid}`;
  return c.redirect(target, 302);
});

// Temporary. Phase 2 replaces this page with the real setup screen.
tagRoutes.get("/setup/:uid", async (c) => {
  const uid = c.req.param("uid").toUpperCase();
  const tag = await getTag(c.env.DB, uid);
  if (!tag || tag.status !== "blank") return notActive(c);

  const pass = await readTapPass(c, uid);
  return c.html(
    <Layout title="Tag not set up yet">
      <h1>This tag is not set up yet.</h1>
      {pass ? (
        <p class="ok">Verified tap. Counter {pass.counter}.</p>
      ) : (
        <p class="warn">Not a verified tap. Tap the tag to verify.</p>
      )}
    </Layout>,
  );
});
```

- [ ] **Step 5: Mount the routes**

```tsx file=src/index.tsx
import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnv } from "./env";
import { Layout } from "./pages/layout";
import { tagRoutes } from "./tags/routes";

const app = new Hono<AppEnv>();

// Deployed environments are HTTPS only.
app.use(async (c, next) => {
  const url = new URL(c.req.url);
  if (c.env.ENV !== "local" && url.protocol === "http:") {
    url.protocol = "https:";
    return c.redirect(url.toString(), 301);
  }
  await next();
});

// Spec section 11: only our own scripts and styles, no framing, no referrer, HSTS.
app.use(
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", "data:"],
      frameAncestors: ["'none'"],
    },
  }),
);

// Requests that change something must come from our own address.
app.use(csrf());

// Every page is personal or short lived, so nothing is cached.
app.use(async (c, next) => {
  await next();
  c.header("Cache-Control", "no-store");
});

app.get("/", (c) =>
  c.html(
    <Layout title="Home systems demo">
      <h1>Home systems demo</h1>
      <p>Tap a tag or scan its code to open a system.</p>
    </Layout>,
  ),
);

app.route("/", tagRoutes);

export default app;
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npm test`
Expected: PASS, every test file, including the 13 tests in `test/tap.test.ts`.

- [ ] **Step 7: Check types**

Run: `npm run typecheck`
Expected: prints nothing and exits 0.

- [ ] **Step 8: Commit**

```bash
git add src/tags/pass.ts src/tags/routes.tsx src/index.tsx test/tap.test.ts
git commit -m "Add tap entry route and tap passes"
```

---

### Task 9: The simulator

**Files:**
- Create: `src/tags/simulator.tsx`
- Modify: `src/index.tsx`
- Test: `test/simulator.test.ts`

**Interfaces:**
- Consumes: `registerTag`; `deriveTagKey`; `expectedMac`; `formatTagLink`; `bytesToHex`, `hexToBytes`, `sha256Hex`, `timingSafeEqual`; `Layout`; `AppEnv`, `Bindings`; `renderSVG` from `uqr`.
- Produces:
  - `createSimTag(env: Bindings): Promise<string>` registers a blank simulated tag and returns its UID.
  - `simulateTap(env: Bindings, base: string, uid: string): Promise<string | null>` counts one read on the simulated chip and returns the signed link, or `null` if the UID is not a simulated tag.
  - `simRoutes`, a Hono app with `GET /sim`, `POST /sim/unlock`, `POST /sim/tags`, `POST /sim/tags/:uid/tap`.

- [ ] **Step 1: Confirm the QR library's interface**

```bash
node -e "import('uqr').then(m => console.log(m.renderSVG('https://example.com/1/FF000000000001').slice(0, 60)))"
```

Expected: prints the start of an SVG document, beginning with `<svg`.

- [ ] **Step 2: Write the failing test**

```ts file=test/simulator.test.ts
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import app from "../src/index";
import { getTag } from "../src/tags/registry";
import { createSimTag, simulateTap } from "../src/tags/simulator";

const BASE = "http://localhost";
const form = (fields: Record<string, string>) => ({
  method: "POST",
  body: new URLSearchParams(fields),
  headers: { origin: BASE, "content-type": "application/x-www-form-urlencoded" },
});

async function unlock(): Promise<string> {
  const res = await app.request(`${BASE}/sim/unlock`, form({ token: "test-admin-token" }), env);
  expect(res.status).toBe(303);
  return res.headers.get("set-cookie")!.match(/admin=[^;]+/)![0];
}

describe("simulated chips (spec section 5.8)", () => {
  it("creates a blank tag whose UID starts with FF", async () => {
    const uid = await createSimTag(env);
    expect(uid).toMatch(/^FF[0-9A-F]{12}$/);
    expect(await getTag(env.DB, uid)).toMatchObject({ source: "simulated", key_version: 0, status: "blank" });
  });

  it("produces links the server accepts, with a counter that rises by one per tap", async () => {
    const uid = await createSimTag(env);

    const first = await simulateTap(env, BASE, uid);
    expect(first).toMatch(new RegExp(`^${BASE}/1/${uid}\\?c=000001&m=[0-9A-F]{16}$`));
    const res = await app.request(first!, { headers: { "cf-connecting-ip": "10.1.0.1" } }, env);
    expect(res.status).toBe(302);
    expect(res.headers.get("set-cookie")).toMatch(/tap=/);

    const second = await simulateTap(env, BASE, uid);
    expect(second).toContain("c=000002");
    expect((await getTag(env.DB, uid))?.last_counter).toBe(1);
  });

  it("returns null for a UID that is not a simulated tag", async () => {
    expect(await simulateTap(env, BASE, "FF0000000000AA")).toBeNull();
  });
});

describe("the /sim pages", () => {
  it("does not exist in production", async () => {
    const res = await app.request("https://example.com/sim", {}, { ...env, ENV: "production" });
    expect(res.status).toBe(404);
  });

  it("asks for the admin token before showing anything", async () => {
    const res = await app.request(`${BASE}/sim`, {}, env);
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toContain("Admin token");
    expect(body).not.toContain("New blank tag");
  });

  it("rejects a wrong admin token", async () => {
    const res = await app.request(`${BASE}/sim/unlock`, form({ token: "wrong" }), env);
    expect(res.status).toBe(403);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("refuses to create a tag or tap without unlocking", async () => {
    expect((await app.request(`${BASE}/sim/tags`, form({}), env)).status).toBe(403);
    const uid = await createSimTag(env);
    expect((await app.request(`${BASE}/sim/tags/${uid}/tap`, form({}), env)).status).toBe(403);
  });

  it("lets an unlocked admin create a tag and tap it", async () => {
    const cookie = await unlock();
    const withCookie = (init: RequestInit) => ({ ...init, headers: { ...init.headers, cookie } });

    const created = await app.request(`${BASE}/sim/tags`, withCookie(form({})), env);
    expect(created.status).toBe(303);

    const list = await (await app.request(`${BASE}/sim`, withCookie({}), env)).text();
    expect(list).toContain("New blank tag");
    const uid = list.match(/FF[0-9A-F]{12}/)![0];

    const tapped = await app.request(`${BASE}/sim/tags/${uid}/tap`, withCookie(form({})), env);
    expect(tapped.status).toBe(200);
    const page = await tapped.text();
    expect(page).toContain(`${BASE}/1/${uid}?c=000001&amp;m=`);
    expect(page).toContain("<svg");
  });

  it("rejects a form posted from another site", async () => {
    const res = await app.request(
      `${BASE}/sim/unlock`,
      {
        method: "POST",
        body: new URLSearchParams({ token: "test-admin-token" }),
        headers: { origin: "https://evil.example", "content-type": "application/x-www-form-urlencoded" },
      },
      env,
    );
    expect(res.status).toBe(403);
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `npm test -- test/simulator.test.ts`
Expected: FAIL, because `../src/tags/simulator` does not exist.

- [ ] **Step 4: Write the simulator**

```tsx file=src/tags/simulator.tsx
// The tag simulator (spec section 5.8). It plays the role of the chip: it keeps a read counter,
// signs links with the tag's slot 1 key, and shows each link as a button and as a QR code.
// It never exists in production.

import { Hono } from "hono";
import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { raw } from "hono/html";
import { renderSVG } from "uqr";
import { bytesToHex, hexToBytes, sha256Hex, timingSafeEqual } from "../bytes";
import type { AppEnv, Bindings } from "../env";
import { Layout } from "../pages/layout";
import { deriveTagKey } from "./keys";
import { formatTagLink } from "./link";
import { registerTag } from "./registry";
import { expectedMac } from "./sun";

// Real NXP chips start with 04, so a simulated UID can never collide with a real one.
const SIM_UID_PREFIX = "FF";
const ADMIN_COOKIE = "admin";
const encoder = new TextEncoder();

export async function createSimTag(env: Bindings): Promise<string> {
  const uid = SIM_UID_PREFIX + bytesToHex(crypto.getRandomValues(new Uint8Array(6)));
  await registerTag(env.DB, uid, 0, "simulated");
  await env.DB.prepare("INSERT INTO sim_tags (uid, counter) VALUES (?, 0)").bind(uid).run();
  return uid;
}

/** Counts one read on the simulated chip and returns the link the chip would emit. */
export async function simulateTap(env: Bindings, base: string, uid: string): Promise<string | null> {
  const row = await env.DB.prepare("UPDATE sim_tags SET counter = counter + 1 WHERE uid = ? RETURNING counter")
    .bind(uid)
    .first<{ counter: number }>();
  if (!row) return null;

  const uidBytes = hexToBytes(uid);
  const key = await deriveTagKey(env, 0, uidBytes, 1);
  const mac = await expectedMac(key, uidBytes, row.counter);
  return formatTagLink(base, uid, row.counter, bytesToHex(mac));
}

/** What the admin cookie holds once unlocked. Not the token itself. */
async function adminCookieValue(env: Bindings): Promise<string | null> {
  return env.ADMIN_TOKEN ? sha256Hex(`sim:${env.ADMIN_TOKEN}`) : null;
}

async function isUnlocked(c: Context<AppEnv>): Promise<boolean> {
  const expected = await adminCookieValue(c.env);
  const got = getCookie(c, ADMIN_COOKIE);
  if (!expected || !got) return false;
  return timingSafeEqual(encoder.encode(got), encoder.encode(expected));
}

function UnlockPage(props: { wrong?: boolean }) {
  return (
    <Layout title="Tag simulator">
      <h1>Tag simulator</h1>
      {props.wrong ? <p class="warn">That token is not right. Check it and try again.</p> : null}
      <form method="post" action="/sim/unlock">
        <p>
          <label>
            Admin token
            <input type="password" name="token" autocomplete="off" required />
          </label>
        </p>
        <button type="submit">Unlock</button>
      </form>
    </Layout>
  );
}

function forbidden(c: Context<AppEnv>) {
  return c.html(<UnlockPage />, 403);
}

export const simRoutes = new Hono<AppEnv>();

// The simulator does not exist in production.
const notInProduction = async (c: Context<AppEnv>, next: () => Promise<void>) => {
  if (c.env.ENV === "production") return c.notFound();
  await next();
};
simRoutes.use("/sim", notInProduction);
simRoutes.use("/sim/*", notInProduction);

simRoutes.post("/sim/unlock", async (c) => {
  const body = await c.req.parseBody();
  const token = typeof body.token === "string" ? body.token : "";

  // Hashing both sides first makes the comparison fixed length whatever was typed.
  const right =
    !!c.env.ADMIN_TOKEN &&
    timingSafeEqual(encoder.encode(await sha256Hex(token)), encoder.encode(await sha256Hex(c.env.ADMIN_TOKEN)));
  if (!right) return c.html(<UnlockPage wrong />, 403);

  setCookie(c, ADMIN_COOKIE, (await adminCookieValue(c.env))!, {
    httpOnly: true,
    secure: c.env.ENV !== "local",
    sameSite: "Lax",
    path: "/sim",
    maxAge: 12 * 60 * 60,
  });
  return c.redirect("/sim", 303);
});

simRoutes.get("/sim", async (c) => {
  if (!(await isUnlocked(c))) return c.html(<UnlockPage />);

  const { results } = await c.env.DB.prepare(
    "SELECT t.uid, t.status, t.last_counter, s.counter FROM sim_tags s JOIN tags t ON t.uid = s.uid ORDER BY t.created_at DESC",
  ).all<{ uid: string; status: string; last_counter: number; counter: number }>();

  return c.html(
    <Layout title="Tag simulator">
      <h1>Tag simulator</h1>
      <p>Each row is a simulated chip. "Tap" makes the next signed link, as a real chip would.</p>
      <form method="post" action="/sim/tags">
        <button type="submit">New blank tag</button>
      </form>
      <table>
        <thead>
          <tr>
            <th>Tag</th>
            <th>Status</th>
            <th>Chip count</th>
            <th>Last accepted</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {results.map((tag) => (
            <tr>
              <td class="link">{tag.uid}</td>
              <td>{tag.status}</td>
              <td>{tag.counter}</td>
              <td>{tag.last_counter}</td>
              <td>
                <form method="post" action={`/sim/tags/${tag.uid}/tap`}>
                  <button type="submit">Tap</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Layout>,
  );
});

simRoutes.post("/sim/tags", async (c) => {
  if (!(await isUnlocked(c))) return forbidden(c);
  await createSimTag(c.env);
  return c.redirect("/sim", 303);
});

simRoutes.post("/sim/tags/:uid/tap", async (c) => {
  if (!(await isUnlocked(c))) return forbidden(c);

  const base = c.env.TAG_LINK_BASE || new URL(c.req.url).origin;
  const link = await simulateTap(c.env, base, c.req.param("uid").toUpperCase());
  if (!link) return c.notFound();

  return c.html(
    <Layout title="Simulated tap">
      <h1>Simulated tap</h1>
      <p>Scan this with a phone camera, or open the link on this device. It works once.</p>
      <div class="qr">{raw(renderSVG(link, { ecc: "M", border: 2 }))}</div>
      <p class="link">{link}</p>
      <p>
        <a class="button" href={link}>
          Open tap link
        </a>
      </p>
      <p>
        <a href="/sim">Back to the simulator</a>
      </p>
    </Layout>,
  );
});
```

- [ ] **Step 5: Mount the simulator**

```tsx file=src/index.tsx
import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnv } from "./env";
import { Layout } from "./pages/layout";
import { tagRoutes } from "./tags/routes";
import { simRoutes } from "./tags/simulator";

const app = new Hono<AppEnv>();

// Deployed environments are HTTPS only.
app.use(async (c, next) => {
  const url = new URL(c.req.url);
  if (c.env.ENV !== "local" && url.protocol === "http:") {
    url.protocol = "https:";
    return c.redirect(url.toString(), 301);
  }
  await next();
});

// Spec section 11: only our own scripts and styles, no framing, no referrer, HSTS.
app.use(
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", "data:"],
      frameAncestors: ["'none'"],
    },
  }),
);

// Requests that change something must come from our own address.
app.use(csrf());

// Every page is personal or short lived, so nothing is cached.
app.use(async (c, next) => {
  await next();
  c.header("Cache-Control", "no-store");
});

app.get("/", (c) =>
  c.html(
    <Layout title="Home systems demo">
      <h1>Home systems demo</h1>
      <p>Tap a tag or scan its code to open a system.</p>
    </Layout>,
  ),
);

app.route("/", tagRoutes);
app.route("/", simRoutes);

export default app;
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npm test`
Expected: PASS, every test file, including the 9 tests in `test/simulator.test.ts`.

- [ ] **Step 7: Check types**

Run: `npm run typecheck`
Expected: prints nothing and exits 0.

- [ ] **Step 8: Try it by hand on this computer**

Run: `npm run dev`, then open `http://localhost:8787/sim`.

1. Open `.dev.vars` in an editor, copy the `ADMIN_TOKEN` value, paste it into the page and press "Unlock".
2. Press "New blank tag". A row appears.
3. Press "Tap", then "Open tap link". Expected: "This tag is not set up yet." and "Verified tap. Counter 1."
4. Press the browser's back button and press "Open tap link" again. Expected: "Not a verified tap. Tap the tag to verify."

Stop the server with Ctrl+C.

- [ ] **Step 9: Commit**

```bash
git add src/tags/simulator.tsx src/index.tsx test/simulator.test.ts
git commit -m "Add tag simulator"
```

---

### Task 10: Deploy the demo and measure it

This task changes things outside this computer. Each step that does so needs the founder's yes at the time. The founder runs the commands that handle secrets, in their own terminal, so the values never pass through the conversation.

**Files:**
- Modify: `wrangler.jsonc`, `README.md`
- Create: `docs/measurements.md`

- [ ] **Step 1: Sign in to Cloudflare (founder)**

```bash
npx wrangler login
```

A browser window opens and asks to allow Wrangler to manage the Cloudflare account. Expected in the terminal: "Successfully logged in."

- [ ] **Step 2: Create the demo database (with the founder's yes)**

```bash
npx wrangler d1 create tap-demo
```

Expected: prints a `database_id`, a string in the form `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`. If Wrangler offers to add the database to the configuration file, answer no. The next step adds it under the `demo` environment by hand.

- [ ] **Step 3: Add the demo environment to the configuration**

Replace `PASTE_DATABASE_ID_FROM_STEP_2` with the id printed in Step 2. A database id is an identifier, not a secret, and is safe to commit.

Change recorded during execution (2026-11-26): the rate limiter's `namespace_id` is `424001` in both places, not `1001`. A namespace id must be unique within the Cloudflare account, and `1001` is the example in Cloudflare's documentation, so another Worker in the same account may already use it.

```jsonc file=wrangler.jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  // The deployed demo is named "tap-demo": this name plus the "demo" environment.
  "name": "tap",
  "main": "src/index.tsx",
  "compatibility_date": "2026-11-26",
  "observability": { "enabled": true },
  "assets": { "directory": "./public" },
  "vars": {
    "ENV": "local",
    "TAP_PASS_MINUTES": "30"
  },
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "tap-local",
      "database_id": "00000000-0000-0000-0000-000000000000",
      "migrations_dir": "migrations"
    }
  ],
  "ratelimits": [
    { "name": "TAP_LIMITER", "namespace_id": "1001", "simple": { "limit": 30, "period": 60 } }
  ],
  // Bindings and variables are not inherited by environments, so they are repeated here.
  "env": {
    "demo": {
      "vars": {
        "ENV": "demo",
        "TAP_PASS_MINUTES": "30"
      },
      "d1_databases": [
        {
          "binding": "DB",
          "database_name": "tap-demo",
          "database_id": "PASTE_DATABASE_ID_FROM_STEP_2",
          "migrations_dir": "migrations"
        }
      ],
      "ratelimits": [
        { "name": "TAP_LIMITER", "namespace_id": "1001", "simple": { "limit": 30, "period": 60 } }
      ]
    }
  }
}
```

Then regenerate the types, because the configuration changed, and run the checks:

```bash
npm run types
```

Run: `npm test` and `npm run typecheck`
Expected: both pass. The tests use the top-level configuration, so adding an environment must not change them.

- [ ] **Step 4: Create the tables in the demo database (with the founder's yes)**

```bash
npx wrangler d1 migrations apply DB --env demo --remote
```

Expected: lists `0001_tags.sql`, asks for confirmation, and reports it applied.

- [ ] **Step 5: Deploy (with the founder's yes)**

```bash
npm run deploy:demo
```

Expected: prints the demo's address, in the form `https://tap-demo.<account-name>.workers.dev`. On an account that has never used Workers, Wrangler first asks the founder to choose the `<account-name>` part.

- [ ] **Step 6: Set the demo's secrets (founder, in their own terminal)**

The test master, created and stored without being displayed. The `$(...)` drops the newline `openssl` prints, and `printf '%s'` adds none, so the stored secret is exactly 64 hex characters:

```bash
printf '%s' "$(openssl rand -hex 32)" | npx wrangler secret put TAG_MASTER_V0 --env demo
```

The admin token. This one the founder needs to know, so it is printed once. Save it in a password manager, then paste it when Wrangler asks:

```bash
openssl rand -hex 16
```

```bash
npx wrangler secret put ADMIN_TOKEN --env demo
```

Expected: each `secret put` reports success. Do not paste either value into the conversation.

- [ ] **Step 7: Check the deployed demo from a computer**

Open `https://tap-demo.<account-name>.workers.dev/sim`, unlock with the admin token, press "New blank tag", "Tap", then "Open tap link".
Expected: "Verified tap. Counter 1."

- [ ] **Step 8: Check it from phones (founder)**

On the computer, press "Tap" again so a fresh QR code is on screen. Then, on an iPhone and on an Android phone:

1. Scan the QR code with the camera and open the link.
2. Expected: the phone shows "This tag is not set up yet." and "Verified tap."
3. Scan the same QR code again. Expected: "Not a verified tap."

Note the phone model, the system version and the browser that opened, for `docs/measurements.md`.

- [ ] **Step 9: Measure processor time**

The free plan allows 10 ms of processor time per request (spec section 17). In one terminal, watch live requests:

```bash
npx wrangler tail --env demo --format json
```

In the browser, do 10 taps from the simulator and open each link. For each `GET /1/...` request the output includes a `cpuTime` value in milliseconds. If the output has no `cpuTime` field, read the same number from the Cloudflare dashboard: Workers, `tap-demo`, Observability, and open each invocation.

Record the 10 values. Stop the tail with Ctrl+C.

- [ ] **Step 10: Write down the measurements**

Create `docs/measurements.md` with this structure, filling every value from Steps 8 and 9:

```markdown
# Measurements

## Processor time on the deployed demo

- Date measured:
- Plan: Workers Free (limit 10 ms per request)
- Route: `GET /1/:uid` with a valid signed link
- Ten samples, in ms:
- Median:
- Highest:
- Any request ended with "exceeded CPU time limit": yes or no

## Phones

| Phone | System version | Browser that opened | First scan | Second scan |
|---|---|---|---|---|
```

Decision rule: if the median is under 5 ms and no request exceeded the limit, stay on the free plan. Otherwise tell the founder the numbers; moving to the $5 plan is their decision.

- [ ] **Step 11: Add the demo address to the README**

Add this section to the end of `README.md`, with the real address from Step 5:

```markdown
## The deployed demo

- Address: https://tap-demo.<account-name>.workers.dev
- Simulator: add `/sim` to the address. It needs the admin token.
- Publish a new version: `npm run deploy:demo`
- Apply new database migrations first when there are any: `npx wrangler d1 migrations apply DB --env demo --remote`
```

- [ ] **Step 12: Commit**

```bash
git add wrangler.jsonc worker-configuration.d.ts README.md docs/measurements.md
git commit -m "Add demo environment and record first measurements"
```

---

### Task 11: Keep a copy of the repository off this computer

The repository exists only on the founder's Mac. This task is the founder's decision. Skip it if the answer is no, and say so in the final summary.

- [ ] **Step 1: Ask the founder**

Ask: "Do you want a private copy of this repository on GitHub, and what should it be called?" Explain in plain words: a remote is a copy of the repository on another computer, and pushing sends the commits there. A private repository is visible only to the founder's account. The copy contains the brief, the spec and the code. It contains no secrets, because `.dev.vars` is ignored.

- [ ] **Step 2: Confirm nothing secret is tracked**

```bash
git ls-files | grep -E '(^|/)\.dev\.vars$|\.env$' ; echo "exit: $?"
```

Expected: prints only `exit: 1`, meaning no such file is tracked.

- [ ] **Step 3: Create the private repository and push (with the founder's yes and chosen name)**

```bash
gh auth status
```

Expected: shows the founder's GitHub account as logged in. If not, the founder runs `gh auth login` first.

```bash
gh repo create <chosen-name> --private --source=. --remote=origin --push
```

Expected: prints the new repository's address and pushes the current branch.

- [ ] **Step 4: Push `main` as well**

```bash
git push origin main
```

Expected: `main` appears on GitHub.

---

## Finishing Phase 1

When every task is done:

1. Run `npm test` and `npm run typecheck` one last time. Both must pass.
2. Use superpowers:finishing-a-development-branch to merge `phase-1-tag-identity` into `main`, explaining the merge to the founder in plain words.
3. Tell the founder what they can now do: open the simulator on the deployed demo, tap, scan with a phone, and see a verified tap.
4. Report the processor-time numbers and the phone results from `docs/measurements.md`.
5. The next step is the detailed plan for Phase 2, written against the code that now exists.

## Spec coverage for this phase

| Spec section | Covered by |
|---|---|
| 4.1 to 4.4 shape, libraries, pieces | Task 1 and the file structure |
| 4.5 environments and settings | Task 1 (`local`), Task 10 (`demo`). `AI_MODEL`, `AI_DAILY_CAP`, `ANTHROPIC_API_KEY` and `RESEND_API_KEY` arrive with the phases that use them |
| 5.1 link format | Task 5 |
| 5.3 verification, steps 1 to 8 | Tasks 3, 4, 7 and 8 |
| 5.4 outcomes of a tap | Task 8 |
| 5.5 key derivation | Task 6 |
| 5.6 key versions | Task 6 |
| 5.7 tap passes | Task 8 |
| 5.8 simulated tags | Task 9 |
| 6 data model: `tags`, `sim_tags`, `tap_passes` | Task 7. Other tables arrive in Phase 2 and Phase 3 |
| 11 headers, cross-site check, tap rate limit, simulator guard | Tasks 1, 8 and 9 |
| 13 tests: AES-CMAC, verification, derivation, replay, link parsing | Tasks 3 to 8 |
| 17 processor limit to measure early | Task 10 |
| Appendix A vectors | Tasks 3, 4 and 6 |

Not in this phase, by design: sign-in, records, access rules, the four scenes, AI, email. See the roadmap.
