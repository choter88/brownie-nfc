# Phase 2: Accounts and Records Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On the deployed demo, a signed-in tech taps a blank simulated tag, types the equipment details, adds a unit photo, picks or creates a home and confirms, then taps again and logs a visit with a typed note.

**Architecture:** The same single TypeScript program on Cloudflare Workers. Three pieces are added: Sign-in (emailed codes and sessions), Access (one pure function that decides what a person may see and do) and Records (homes, systems, logs and photos). D1 holds the records, R2 holds the photo files, and Resend sends sign-in codes with one plain HTTPS request. Pages stay server-rendered. One small script on the phone shrinks and uploads photos.

**Tech Stack:** TypeScript, Cloudflare Workers, Wrangler 4, Hono 4, D1, R2, Resend's HTTP API, Vitest 5 with `@cloudflare/vitest-plugin`, `uqr`. No new packages.

**Verified:** On 2026-11-26 every code block in this plan was extracted into a throwaway folder outside the repository, on top of a copy of `main`, and run task by task. Each task's new tests failed before its code was added and passed after. The full test suite and the type check passed at the end of every task, ending at 211 tests. During execution, task reviews added two tests (Tasks 8 and 10, so the totals from Task 8 on read one or two higher than first planned), and the final security review added three more, for 216 in all. Each change is recorded under its task. The migration was applied to a local database that already held Phase 1 rows, and kept every tag and counter. The demo build bundled. A local server then ran the whole flow in a browser: tap, sign in with a code, the setup form, the photo script shrinking a 4000 by 3000 picture to 1600 by 1200 and uploading it, confirm, and a logged visit marked verified on site. Nothing from that run is in the repository.

**Spec:** [Stage 0 demo design](../specs/2026-11-26-stage-0-demo-design.md), sections 6, 7, 8.1 to 8.3, 9, 11, 12 and 13. Where this plan and the spec disagree, the spec wins and the plan must be corrected, except for the decisions listed under "Decisions this plan makes", which the founder approves with this plan.

**Roadmap:** [Stage 0 roadmap](2026-11-26-stage-0-roadmap.md), Phase 2.

## Founder decisions (2026-11-26)

| Question | Decision |
|---|---|
| The demo provider's name | **Demo Heating & Air.** The seed script can rename it with one command, for example before a meeting |
| Who plays the tech and the office | The tech is the founder's main address, which is also the address the Resend account is made with. The office is the same address with `+office` before the `@`. Both are typed into the seed command and never stored in the repository |
| Buy a domain now | **Not yet.** Phase 2 sends codes from Resend's test sender, which Resend's documentation says delivers only to the address the Resend account was made with. Only the tech needs codes in Phase 2, so that is enough. Phase 3 needs a domain for the homeowner, ideally once the product name is chosen |
| Where photos live | **R2, turned on now.** Turning R2 on is a checkout in the Cloudflare dashboard that likely asks for a payment card. Usage stays $0 within 10 GB stored |

## Global Constraints

- **The founder reviews and steers and is new to git.** Explain each git command in one or two plain sentences the first time it is used in conversation with the founder.
- **No em dashes** in any text a user can see: page copy, error messages, emails.
- **Every message says what happened and what to do next, in plain words** (spec section 12).
- **Secrets and personal addresses never enter the conversation or the repository.** Never print, read back or commit `.dev.vars`, `TAG_MASTER_V0`, `ADMIN_TOKEN` or `RESEND_API_KEY`. The founder types their own email addresses into the seed command themselves.
- **Frozen.** Nothing in this plan may change tag link format version 1, key derivation version 1, the signature check, or the expected values in `test/cmac.test.ts`, `test/sun.test.ts` and `test/keys.test.ts`. Never edit `migrations/0001_tags.sql`: it is applied to the deployed demo. A migration is never edited after it has been applied anywhere except a throwaway database.
- **No new packages.** Runtime dependencies stay `hono` and `uqr`. Adding any package needs the founder's approval. Zod arrives in Phase 4 with the AI schemas.
- **Every task ends with `npm test` and `npm run typecheck` passing, then a commit.**
- **Outward-facing actions need the founder's yes at the time:** turning on R2, creating the R2 bucket, creating the Resend account and key, applying migrations to the demo database, deploying, and pushing to GitHub. Approval of this plan is not that yes.
- **If a tool rejects configuration given here** because its current version differs, follow the tool's error message and current documentation, make the smallest change that works, and record the change in this file in the same commit.
- **Test tag UIDs start with `FF`**, like every simulated tag. Real NXP chips start with `04`.
- Work on a branch named `phase-2-accounts-records`, created from `main` before Task 1.
- Code blocks below that carry `file=...` are the complete contents of that file at that point in the plan.

## Model per task

The founder asked for the cheapest model that does each job well. Every task below has complete code, so most go to Haiku.

| Work | Model |
|---|---|
| Tasks 1, 3 to 11 (complete code given) | Haiku |
| Task 2 (migration over existing data, configuration and generated types) | Sonnet |
| Task 12 (deploy and phone checks with the founder) | Sonnet, with the founder at each outward step |
| Review after each task, and any fix a review asks for | Sonnet |
| Final security review of the whole phase | Opus |

## How this plan settles the notes carried from Phase 1

| Note in the roadmap | Settled by |
|---|---|
| One tap pass per browser | **Kept, on purpose.** A tech who taps, logs, then taps the next system and logs is never affected. A tech who taps two systems first and logs the first one afterwards gets that log marked "not verified on site", which is visible on the page with the words "Tap the tag to mark this visit verified", and one more tap fixes it. Nothing is lost or blocked. If pilot techs work in that order, the fix is one cookie per tag instead of one per browser |
| The iPhone camera did not keep the pass between scans | **Checked in Task 12, step 7, on the real phone.** Within one browser tab the pass survives sign-in, which the tests and a browser run confirm. The phone check also tests the harder case: whether a later camera scan opens in the same browser, so the 90-day sign-in survives between taps. The step says what to record and when to stop |
| `tags.thing_id` has no foreign key | **Added in Task 2.** Migration 0002 rebuilds the `tags` table with the foreign key, keeping every row and counter. It also adds two rules: a blank tag is linked to nothing and an active tag is linked to a system, and a system has at most one active tag |
| Cookie settings are written twice | **One helper, `src/cookies.ts`, in Task 1.** The tap pass, the simulator and the new sign-in cookie all use it |
| `src/env.ts` repeats the generated `Env` type | **Task 1.** `Bindings` is now built from the generated `Env`, and lists only secrets by hand, because secrets are not in `wrangler.jsonc` |
| The error page passes every framework error through | **Task 1.** Only refusals below 500 keep their own response. Anything 500 or above shows the apology page |
| A refused cross-site form shows "Forbidden" | **Task 1.** It shows a page in plain words |
| Expired tap passes are never deleted | **Task 1.** Each new pass clears expired ones. Sign-in codes and sessions get the same treatment in Task 4 |
| The temporary `/setup` page | **Replaced in Task 10** by the real setup screen |
| Processor time on the free plan | **Measured again in Task 12** for the new pages. The choice of plan stays with the founder, and the final re-measure before the first provider meeting is in Phase 4 |

## Decisions this plan makes

Each of these fills a gap in the spec or departs from it slightly. The founder approves them with this plan.

1. **Tables for later phases wait.** `invites` arrives in Phase 3 and `ai_usage` in Phase 4, with the features that use them. Adding a table later is backward compatible.
2. **No CHECK lists for words that will grow,** such as log types, grant scopes and member roles. SQLite cannot change a CHECK rule without rebuilding the table, and the logs table in particular is append-only and painful to rebuild. The program writes only the words its TypeScript types allow.
3. **A person works for at most one provider in Stage 0,** enforced by a unique index that a later migration can drop without rebuilding anything.
4. **Any member of a provider counts as "a provider's tech"** in the access rules, whether their role is `owner` or `tech`. Small HVAC companies often have an owner who also does service calls.
5. **A photo on a log entry is visible to the owner and to the provider that wrote the entry,** which is stricter than the spec's "a provider with a grant". It matches the rule that a provider never sees another provider's entries.
6. **The photo upload limit counts per person, not per session.** For a tech with one phone it is the same thing.
7. **A system's name is its kind's name** ("Furnace") at setup. The spec lists a `name` column but no step that sets it.
8. **The setup log entry's card records the tag's UID,** so a later re-linked tag still shows which tag was first placed.
9. **The handoff screen (spec section 8.2, step 7) waits for Phase 3,** because it needs invites. After setup, the tech lands on the system's page.
10. **Kind definitions are read with a TypeScript type, not Zod.** They are written only by our own migration. Zod arrives in Phase 4 for AI answers, which do need checking.
11. **The visit log keeps the spec's two steps, note then card, even without AI.** Phase 4 then only adds the AI call inside `draftCard`, which stays as the fallback.
12. **Dates show in the viewer's time zone as Cloudflare estimates it from their connection,** and in UTC in tests and on this computer.

## Backward compatibility

- **Tag links and keys:** nothing in this plan touches link format version 1, key derivation version 1 or the signature check. Every tag link made in Phase 1 keeps working.
- **Migration 0002 rebuilds the `tags` table.** Every tag, every accepted counter and every simulated chip counter is kept. Unexpired tap passes are dropped, which only means the next tap issues a new one. On the demo database the migration runs as one transaction, so it either completes fully or changes nothing.
- **Cookies:** `tap` is unchanged. `sid` is new.
- **The demo database is disposable** (spec section 15). Nothing here is a permanent commitment. From the pilot onward, any database change must keep existing records readable.

## File Structure

| File | Responsibility |
|---|---|
| `migrations/0002_records.sql` | People, providers, homes, kinds, systems, grants, logs, photos, sign-in codes and sessions. Rebuilds `tags` with its foreign key. Seeds the six kinds |
| `wrangler.jsonc` | Adds the photo bucket, two rate limiters and the email sender address |
| `src/env.ts` | `Bindings` built from the generated `Env`, plus the secrets |
| `src/cookies.ts` | The one place cookie settings live |
| `src/email.ts` | Sends an email through Resend, or prints it locally |
| `src/signin/codes.ts` | Sign-in codes: create, check, limits |
| `src/signin/session.ts` | Sessions: create, read, renew, end. People: find or create |
| `src/signin/routes.tsx` | The sign-in pages |
| `src/access.ts` | `accessFor` and `canSeePhoto`: every access decision |
| `src/records/things.ts` | Reading systems, history, kinds and recent homes |
| `src/records/photos.ts` | Storing, finding and serving photos, and the upload route |
| `src/records/setup.tsx` | The setup page and its single-transaction confirm |
| `src/records/system.tsx` | The system page, the log card and confirming a visit |
| `src/pages/format.ts` | Dates in the viewer's time zone |
| `src/pages/photo-input.tsx` | The camera button used by setup and visit forms |
| `src/pages/layout.tsx` | Adds `APP_NAME`, the placeholder product name |
| `src/tags/routes.tsx` | Loses the temporary setup page. Exports the "not active" card |
| `public/photo.js` | Shrinks a photo on the phone and uploads it |
| `public/app.css` | Form styles for phones |
| `scripts/seed-sql.ts`, `scripts/seed-demo.mjs` | Load the demo provider, tech and office |
| `test/seed.ts` | Test rows: providers, people, photos, tags, systems |
| `test/browser.ts` | A test stand-in for a phone's browser that keeps cookies |
| `test/*.test.ts` | One test file per piece, plus `scenes.test.ts` for the end-to-end flow |

---

### Task 1: Tidy-ups carried from Phase 1

**Files:**
- Create: `src/cookies.ts`, `test/pass.test.ts`
- Modify: `src/env.ts`, `src/tags/pass.ts`, `src/tags/simulator.tsx`, `src/index.tsx`, `test/errors.test.ts`

**Interfaces:**
- Produces: `setAppCookie(c, name, value, maxAgeSeconds, path = "/")` and `clearAppCookie(c, name, path = "/")` from `src/cookies.ts`. `Bindings` from `src/env.ts` is now `Omit<Env, "ENV" | "TAG_MASTER_V0" | "ADMIN_TOKEN">` plus `ENV: string` and the optional secrets, so every binding added to `wrangler.jsonc` appears in it after `npm run types`.

- [ ] **Step 1: Create the branch**

```bash
git switch -c phase-2-accounts-records
```

Plain words for the founder: this starts a separate line of work. `main` stays as it is until Phase 2 is finished and merged.

- [ ] **Step 2: Write the failing tests**

```ts file=test/pass.test.ts
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import app from "../src/index";
import { bytesToHex, hexToBytes } from "../src/bytes";
import { deriveTagKey } from "../src/tags/keys";
import { formatTagLink } from "../src/tags/link";
import { registerTag } from "../src/tags/registry";
import { expectedMac } from "../src/tags/sun";

describe("tap pass housekeeping", () => {
  it("deletes expired passes when it issues a new one", async () => {
    const uid = "FF00000000D001";
    await registerTag(env.DB, uid, 0, "simulated");
    await env.DB.prepare(
      "INSERT INTO tap_passes (token_hash, tag_uid, counter, created_at, expires_at) VALUES ('OLD', ?, 1, 1, 2)",
    )
      .bind(uid)
      .run();

    const key = await deriveTagKey(env, 0, hexToBytes(uid), 1);
    const link = formatTagLink("http://localhost", uid, 2, bytesToHex(await expectedMac(key, hexToBytes(uid), 2)));
    const res = await app.request(link, { headers: { "cf-connecting-ip": "10.3.0.1" } }, env);
    expect(res.headers.get("set-cookie")).toMatch(/tap=/);

    const { results } = await env.DB.prepare("SELECT token_hash FROM tap_passes WHERE tag_uid = ?").bind(uid).all();
    expect(results).toHaveLength(1);
    expect(results[0].token_hash).not.toBe("OLD");
  });
});
```

```ts file=test/errors.test.ts
import { env } from "cloudflare:workers";
import { HTTPException } from "hono/http-exception";
import { describe, expect, it } from "vitest";
import app from "../src/index";
import { bytesToHex, hexToBytes } from "../src/bytes";
import { deriveTagKey } from "../src/tags/keys";
import { formatTagLink } from "../src/tags/link";
import { getTag, registerTag } from "../src/tags/registry";
import { expectedMac } from "../src/tags/sun";

const BASE = "http://localhost";
const UID = "FF00000000E1";

describe("failures never show a bare error", () => {
  it("still redirects a valid tap when storing the pass fails", async () => {
    const uid = UID + "01";
    await registerTag(env.DB, uid, 0, "simulated");
    const key = await deriveTagKey(env, 0, hexToBytes(uid), 1);
    const mac = bytesToHex(await expectedMac(key, hexToBytes(uid), 5));

    await env.DB.prepare("ALTER TABLE tap_passes RENAME TO tap_passes_off").run();
    try {
      const res = await app.request(
        formatTagLink(BASE, uid, 5, mac),
        { headers: { "cf-connecting-ip": "10.2.0.1" } },
        env,
      );
      expect(res.status).toBe(302);
      expect(res.headers.get("location")).toBe(`/setup/${uid}`);
      expect(res.headers.get("set-cookie")).toBeNull();
    } finally {
      await env.DB.prepare("ALTER TABLE tap_passes_off RENAME TO tap_passes").run();
    }
    expect((await getTag(env.DB, uid))?.last_counter).toBe(5);
  });

  it("shows an apology page when something unexpected breaks", async () => {
    const broken = { ...env, TAP_LIMITER: { limit: async () => { throw new Error("limiter down"); } } };
    const res = await app.request(
      formatTagLink(BASE, UID + "02"),
      { headers: { "cf-connecting-ip": "10.2.0.2" } },
      broken,
    );
    expect(res.status).toBe(500);
    expect(await res.text()).toContain("Something went wrong");
  });

  it("hides the detail of a server error raised on purpose", async () => {
    const broken = {
      ...env,
      TAP_LIMITER: { limit: async () => { throw new HTTPException(503, { message: "internal detail" }); } },
    };
    const res = await app.request(
      formatTagLink(BASE, UID + "03"),
      { headers: { "cf-connecting-ip": "10.2.0.3" } },
      broken,
    );
    expect(res.status).toBe(500);
    const body = await res.text();
    expect(body).toContain("Something went wrong");
    expect(body).not.toContain("internal detail");
  });

  it("explains a refused cross-site form in plain words", async () => {
    const res = await app.request(
      `${BASE}/sim/unlock`,
      {
        method: "POST",
        body: new URLSearchParams({ token: "x" }),
        headers: { origin: "https://evil.example", "content-type": "application/x-www-form-urlencoded" },
      },
      env,
    );
    expect(res.status).toBe(403);
    expect(await res.text()).toContain("It did not come from this site.");
  });

  it("shows a not-found page", async () => {
    const res = await app.request(`${BASE}/no-such-page`, {}, env);
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("Page not found");
  });
});
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `npm test -- test/pass.test.ts test/errors.test.ts`
Expected: FAIL, 3 tests. The expired pass is still there (2 rows, not 1), a deliberate 503 passes through with its detail, and the cross-site refusal says only "Forbidden".

- [ ] **Step 4: Write the implementation**

```ts file=src/cookies.ts
// The one place cookie settings live (spec section 11): HttpOnly, SameSite=Lax, set by the server,
// and Secure everywhere except on this computer, where the address is plain http.

import type { Context } from "hono";
import { deleteCookie, setCookie } from "hono/cookie";
import type { AppEnv } from "./env";

export function setAppCookie(c: Context<AppEnv>, name: string, value: string, maxAgeSeconds: number, path = "/"): void {
  setCookie(c, name, value, {
    httpOnly: true,
    secure: c.env.ENV !== "local",
    sameSite: "Lax",
    path,
    maxAge: maxAgeSeconds,
  });
}

export function clearAppCookie(c: Context<AppEnv>, name: string, path = "/"): void {
  deleteCookie(c, name, { path, secure: c.env.ENV !== "local" });
}
```

```ts file=src/env.ts
/**
 * Everything the program receives from its environment (spec section 4.5).
 *
 * Bindings and settings declared in wrangler.jsonc come from the `Env` type that `npm run types`
 * writes to worker-configuration.d.ts, so this file cannot drift from the configuration. Secrets
 * are not declared in wrangler.jsonc, so they are listed here, optional because any may be unset.
 */
export type Bindings = Omit<Env, "ENV" | "TAG_MASTER_V0" | "ADMIN_TOKEN"> & {
  /** A plain string on purpose: any value other than "local" or "demo" counts as production. */
  ENV: string;
  /** Optional. When unset, tag links use the address the request came in on. */
  TAG_LINK_BASE?: string;
  TAG_MASTER_V0?: string;
  ADMIN_TOKEN?: string;
};

/** Test keys and the simulator exist only here. Any other value, including a missing or mistyped one, counts as production. */
export function isTestEnv(env: Pick<Bindings, "ENV">): boolean {
  return env.ENV === "local" || env.ENV === "demo";
}

export type AppEnv = { Bindings: Bindings };
```

```ts file=src/tags/pass.ts
// Tap passes (spec section 5.7): short-lived proof, held in a cookie, that this browser
// arrived by a fresh, valid tap on one particular tag.

import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import { randomToken, sha256Hex } from "../bytes";
import { setAppCookie } from "../cookies";
import type { AppEnv } from "../env";

const COOKIE = "tap";

export type TapPass = { tag_uid: string; counter: number; created_at: number; expires_at: number };

export async function issueTapPass(c: Context<AppEnv>, tagUid: string, counter: number): Promise<void> {
  const token = randomToken();
  const minutes = Number(c.env.TAP_PASS_MINUTES) || 30;
  const now = Date.now();

  await c.env.DB.batch([
    // Expired passes are useless, so each new pass clears them out.
    // ponytail: scans the whole table, which stays tiny because passes last 30 minutes.
    c.env.DB.prepare("DELETE FROM tap_passes WHERE expires_at <= ?").bind(now),
    c.env.DB.prepare(
      "INSERT INTO tap_passes (token_hash, tag_uid, counter, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
    ).bind(await sha256Hex(token), tagUid, counter, now, now + minutes * 60_000),
  ]);

  setAppCookie(c, COOKIE, token, minutes * 60);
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

```tsx file=src/tags/simulator.tsx
// The tag simulator (spec section 5.8). It plays the role of the chip: it keeps a read counter,
// signs links with the tag's slot 1 key, and shows each link as a button and as a QR code.
// It never exists in production.

import { Hono } from "hono";
import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import { raw } from "hono/html";
import { renderSVG } from "uqr";
import { bytesToHex, hexToBytes, sha256Hex, timingSafeEqual } from "../bytes";
import { setAppCookie } from "../cookies";
import { isTestEnv, type AppEnv, type Bindings } from "../env";
import { Layout } from "../pages/layout";
import { deriveTagKey } from "./keys";
import { formatTagLink, parseTagLink } from "./link";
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

// The simulator exists only in local and demo.
const onlyInTestEnv = async (c: Context<AppEnv>, next: () => Promise<void>) => {
  if (!isTestEnv(c.env)) return c.notFound();
  await next();
};
simRoutes.use("/sim", onlyInTestEnv);
simRoutes.use("/sim/*", onlyInTestEnv);

simRoutes.post("/sim/unlock", async (c) => {
  const body = await c.req.parseBody();
  const token = typeof body.token === "string" ? body.token : "";

  // Hashing both sides first makes the comparison fixed length whatever was typed.
  const right =
    !!c.env.ADMIN_TOKEN &&
    timingSafeEqual(encoder.encode(await sha256Hex(token)), encoder.encode(await sha256Hex(c.env.ADMIN_TOKEN)));
  if (!right) return c.html(<UnlockPage wrong />, 403);

  setAppCookie(c, ADMIN_COOKIE, (await adminCookieValue(c.env))!, 12 * 60 * 60, "/sim");
  return c.redirect("/sim", 303);
});

simRoutes.get("/sim", async (c) => {
  if (!(await isUnlocked(c))) return c.html(<UnlockPage />);

  const { results } = await c.env.DB.prepare(
    "SELECT t.uid, t.status, t.last_counter, s.counter FROM sim_tags s JOIN tags t ON t.uid = s.uid ORDER BY t.created_at DESC, t.rowid DESC",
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

function tagLinkBase(c: Context<AppEnv>): string {
  return c.env.TAG_LINK_BASE || new URL(c.req.url).origin;
}

// Tap counts one read, then sends the browser to a plain page for that link. Going back or
// reloading then shows the same link again instead of submitting the Tap button a second time.
simRoutes.post("/sim/tags/:uid/tap", async (c) => {
  if (!(await isUnlocked(c))) return forbidden(c);

  const uid = c.req.param("uid").toUpperCase();
  const link = await simulateTap(c.env, tagLinkBase(c), uid);
  if (!link) return c.notFound();

  return c.redirect(`/sim/tags/${uid}/link${new URL(link).search}`, 303);
});

simRoutes.get("/sim/tags/:uid/link", async (c) => {
  if (!(await isUnlocked(c))) return c.html(<UnlockPage />);

  const parsed = parseTagLink(c.req.param("uid"), new URL(c.req.url).searchParams);
  if (!parsed || parsed.counter === undefined || parsed.mac === undefined) return c.notFound();
  const link = formatTagLink(tagLinkBase(c), parsed.uid, parsed.counter, parsed.mac);

  return c.html(
    <Layout title="Simulated tap">
      <h1>Simulated tap</h1>
      <p>Scan this with a phone camera, or open the link on this device. It works once.</p>
      <p>Going back or reloading shows this same link. For a new one, press Tap in the simulator.</p>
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

```tsx file=src/index.tsx
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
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

app.notFound((c) =>
  c.html(
    <Layout title="Page not found">
      <h1>Page not found</h1>
      <p>There is nothing at this address.</p>
      <p>
        <a href="/">Go to the home page</a>
      </p>
    </Layout>,
    404,
  ),
);

app.onError((error, c) => {
  // A refused cross-site form gets a page in plain words instead of the bare text "Forbidden".
  if (error instanceof HTTPException && error.status === 403) {
    return c.html(
      <Layout title="Not accepted">
        <h1>That was not accepted</h1>
        <p>It did not come from this site. Go back, reload the page and try again.</p>
        <p>
          <a href="/">Go to the home page</a>
        </p>
      </Layout>,
      403,
    );
  }
  // Other deliberate refusals keep their own response. Server errors never pass through.
  if (error instanceof HTTPException && error.status < 500) return error.getResponse();
  console.error(
    JSON.stringify({ event: "unhandled_error", path: new URL(c.req.url).pathname, message: String(error) }),
  );
  return c.html(
    <Layout title="Something went wrong">
      <h1>Something went wrong</h1>
      <p>Sorry, this page did not load. Please try again in a moment.</p>
      <p>
        <a href="/">Go to the home page</a>
      </p>
    </Layout>,
    500,
  );
});

export default app;
```

- [ ] **Step 5: Run every test and the type check**

Run: `npm test`
Expected: PASS, 98 tests.

Run: `npm run typecheck`
Expected: prints nothing after the command line and exits 0.

- [ ] **Step 6: Commit**

```bash
git add src/cookies.ts src/env.ts src/tags/pass.ts src/tags/simulator.tsx src/index.tsx test/pass.test.ts test/errors.test.ts
git commit -m "Share cookie settings, derive bindings from generated types, tidy error pages"
```

---

### Task 2: Records tables and the new bindings

Change recorded during execution (2026-11-26, final security review): migration 0002 also has a trigger that quietly skips an insert whose id already exists, because INSERT OR REPLACE could otherwise rewrite history without firing the delete trigger. A test covers it. The code blocks in this task show the code as first planned.

**Files:**
- Create: `migrations/0002_records.sql`, `test/seed.ts`, `test/records-schema.test.ts`
- Modify: `wrangler.jsonc`, `test/tap.test.ts`
- Generated: `worker-configuration.d.ts`

**Interfaces:**
- Produces, in `test/seed.ts`: `FURNACE` (the furnace kind's id), `addProvider(name?) => Promise<string>`, `addPerson(provider?: { id; role: "owner" | "tech" }, name?) => Promise<{ id; email }>`, `addPhoto(personId) => Promise<string>` (a row only, no file), `addBlankTag() => Promise<string>` (with a `sim_tags` row), `addThing({ providerId, techId, ownerId?, labelPhoto? }) => Promise<SeededThing>` and `addProviderWithThing()`. `SeededThing` is `{ thingId, placeId, tagUid, unitPhotoId, labelPhotoId }`. The seeded system's details are manufacturer Carrier, model 59SC5, serial SN-12345, year 2019, in a home labelled "12 Oak Street", for a provider named "Test Heating" unless another name is given.
- Produces, in the environment: `PHOTOS` (R2), `SIGNIN_LIMITER` (5 a minute), `PHOTO_LIMITER` (20 a minute) and `EMAIL_FROM`.
- Note: the new foreign key means a tag can no longer point at a made-up system, so three Phase 1 tap tests that did exactly that now use real systems from `test/seed.ts`. The four tests that read the temporary setup page to see whether a pass was valid now ask `readTapPass` directly, so Task 10 can replace that page without touching this file.

- [ ] **Step 1: Write the failing tests**

```ts file=test/seed.ts
// Rows for tests, written straight to the database. Each call makes new, unique rows.

import { env } from "cloudflare:workers";
import { registerTag } from "../src/tags/registry";

let serial = 0;
const next = () => ++serial;

/** The furnace kind seeded by migrations/0002_records.sql. */
export const FURNACE = "e339d82b-e00f-428a-b941-4aa1a474ffc2";

export async function addProvider(name = "Test Heating"): Promise<string> {
  const id = crypto.randomUUID();
  await env.DB.prepare("INSERT INTO providers (id, name, contact_email, created_at) VALUES (?, ?, ?, ?)")
    .bind(id, name, `office${next()}@example.com`, Date.now())
    .run();
  return id;
}

/** A person, optionally a member of a provider. */
export async function addPerson(
  provider?: { id: string; role: "owner" | "tech" },
  name: string | null = "Test person",
): Promise<{ id: string; email: string }> {
  const id = crypto.randomUUID();
  const email = `person${next()}@example.com`;
  await env.DB.prepare("INSERT INTO people (id, email, name, created_at) VALUES (?, ?, ?, ?)")
    .bind(id, email, name, Date.now())
    .run();
  if (provider) {
    await env.DB.prepare("INSERT INTO provider_members (provider_id, person_id, role, created_at) VALUES (?, ?, ?, ?)")
      .bind(provider.id, id, provider.role, Date.now())
      .run();
  }
  return { id, email };
}

/** A photo row only. Tests that serve the file also put it in R2. */
export async function addPhoto(personId: string): Promise<string> {
  const id = crypto.randomUUID();
  await env.DB.prepare("INSERT INTO photos (id, uploaded_by_person_id, bytes, created_at) VALUES (?, ?, 4, ?)")
    .bind(id, personId, Date.now())
    .run();
  return id;
}

/** A fresh blank simulated tag, with its chip counter at 0. */
export async function addBlankTag(): Promise<string> {
  const uid = "FFAA" + next().toString(16).toUpperCase().padStart(10, "0");
  await registerTag(env.DB, uid, 0, "simulated");
  await env.DB.prepare("INSERT INTO sim_tags (uid, counter) VALUES (?, 0)").bind(uid).run();
  return uid;
}

export type SeededThing = {
  thingId: string;
  placeId: string;
  tagUid: string;
  unitPhotoId: string;
  labelPhotoId: string | null;
};

/** A home with one system in the state setup leaves it: an active tag, a service grant and a setup log. */
export async function addThing(opts: {
  providerId: string;
  techId: string;
  ownerId?: string;
  labelPhoto?: boolean;
}): Promise<SeededThing> {
  const now = Date.now();
  const placeId = crypto.randomUUID();
  const thingId = crypto.randomUUID();
  const unitPhotoId = await addPhoto(opts.techId);
  const labelPhotoId = opts.labelPhoto ? await addPhoto(opts.techId) : null;
  const tagUid = await addBlankTag();
  const details = { manufacturer: "Carrier", model: "59SC5", serial: "SN-12345", year_made: "2019" };

  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO places (id, label, owner_person_id, created_by_provider_id, created_at) VALUES (?, ?, ?, ?, ?)",
    ).bind(placeId, "12 Oak Street", opts.ownerId ?? null, opts.providerId, now),
    env.DB.prepare(
      `INSERT INTO things (id, place_id, kind_id, name, details, unit_photo_id, label_photo_id,
         service_provider_id, created_by_provider_id, created_at)
       VALUES (?, ?, ?, 'Furnace', ?, ?, ?, ?, ?, ?)`,
    ).bind(thingId, placeId, FURNACE, JSON.stringify(details), unitPhotoId, labelPhotoId, opts.providerId, opts.providerId, now),
    env.DB.prepare("UPDATE tags SET status = 'active', thing_id = ? WHERE uid = ?").bind(thingId, tagUid),
    env.DB.prepare(
      "INSERT INTO grants (id, thing_id, provider_id, scope, granted_by, created_at) VALUES (?, ?, ?, 'service', 'setup', ?)",
    ).bind(crypto.randomUUID(), thingId, opts.providerId, now),
    env.DB.prepare(
      `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, verified_on_site, created_at)
       VALUES (?, ?, 'setup', ?, ?, ?, 1, ?)`,
    ).bind(crypto.randomUUID(), thingId, opts.techId, opts.providerId, JSON.stringify({ tag_uid: tagUid }), now),
  ]);
  return { thingId, placeId, tagUid, unitPhotoId, labelPhotoId };
}

/** A provider, one of its techs, and a system that provider set up. */
export async function addProviderWithThing(): Promise<SeededThing & { providerId: string; techId: string }> {
  const providerId = await addProvider();
  const tech = await addPerson({ id: providerId, role: "tech" });
  return { providerId, techId: tech.id, ...(await addThing({ providerId, techId: tech.id })) };
}
```

```ts file=test/records-schema.test.ts
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { addPerson, addProviderWithThing } from "./seed";

describe("kinds (spec section 6)", () => {
  it("seeds six kinds at version 1, each with the same four fields", async () => {
    const { results } = await env.DB.prepare("SELECT slug, version, definition FROM kinds ORDER BY rowid").all<{
      slug: string;
      version: number;
      definition: string;
    }>();
    expect(results.map((k) => k.slug)).toEqual([
      "furnace",
      "air_conditioner",
      "heat_pump",
      "water_heater",
      "boiler",
      "other",
    ]);
    for (const kind of results) {
      expect(kind.version).toBe(1);
      expect(JSON.parse(kind.definition).fields.map((f: { key: string }) => f.key)).toEqual([
        "manufacturer",
        "model",
        "serial",
        "year_made",
      ]);
    }
  });
});

describe("logs are append-only (spec section 6)", () => {
  it("rejects an UPDATE", async () => {
    const { thingId } = await addProviderWithThing();
    await expect(
      env.DB.prepare("UPDATE logs SET raw_note = 'changed' WHERE thing_id = ?").bind(thingId).run(),
    ).rejects.toThrow(/append-only/);
  });

  it("rejects a DELETE", async () => {
    const { thingId } = await addProviderWithThing();
    await expect(env.DB.prepare("DELETE FROM logs WHERE thing_id = ?").bind(thingId).run()).rejects.toThrow(
      /append-only/,
    );
    const row = await env.DB.prepare("SELECT count(*) AS n FROM logs WHERE thing_id = ?").bind(thingId).first<{ n: number }>();
    expect(row?.n).toBe(1);
  });

  it("requires a correction to name the entry it corrects", async () => {
    const { thingId, techId } = await addProviderWithThing();
    await expect(
      env.DB.prepare(
        `INSERT INTO logs (id, thing_id, type, author_person_id, card, verified_on_site, created_at)
         VALUES ('c1', ?, 'correction', ?, '{}', 0, 1)`,
      )
        .bind(thingId, techId)
        .run(),
    ).rejects.toThrow();
  });
});

describe("tags point only at real systems", () => {
  it("refuses to link a tag to a system that does not exist", async () => {
    const { tagUid } = await addProviderWithThing();
    await expect(
      env.DB.prepare("UPDATE tags SET thing_id = 'no-such-thing' WHERE uid = ?").bind(tagUid).run(),
    ).rejects.toThrow(/FOREIGN KEY/);
  });

  it("refuses an active tag with no system and a blank tag with one", async () => {
    const { tagUid, thingId } = await addProviderWithThing();
    await expect(
      env.DB.prepare("UPDATE tags SET thing_id = NULL WHERE uid = ?").bind(tagUid).run(),
    ).rejects.toThrow();
    await expect(env.DB.prepare("UPDATE tags SET status = 'blank' WHERE uid = ?").bind(tagUid).run()).rejects.toThrow();
    expect(thingId).toBeTruthy();
  });

  it("allows only one active tag per system", async () => {
    const { thingId } = await addProviderWithThing();
    await expect(
      env.DB.prepare(
        "INSERT INTO tags (uid, key_version, source, status, thing_id, created_at) VALUES ('FFBB0000000001', 0, 'simulated', 'active', ?, 1)",
      )
        .bind(thingId)
        .run(),
    ).rejects.toThrow(/UNIQUE/);
  });
});

describe("people", () => {
  it("stores email addresses in lowercase only", async () => {
    await expect(
      env.DB.prepare("INSERT INTO people (id, email, created_at) VALUES ('p1', 'Someone@Example.com', 1)").run(),
    ).rejects.toThrow();
    expect((await addPerson()).email).toMatch(/^person\d+@example\.com$/);
  });

  it("lets a person work for one provider at most", async () => {
    const { providerId, techId } = await addProviderWithThing();
    await env.DB.prepare("INSERT INTO providers (id, name, contact_email, created_at) VALUES ('other', 'Other', 'o@example.com', 1)").run();
    await expect(
      env.DB.prepare("INSERT INTO provider_members (provider_id, person_id, role, created_at) VALUES ('other', ?, 'tech', 1)")
        .bind(techId)
        .run(),
    ).rejects.toThrow(/UNIQUE/);
    expect(providerId).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- test/records-schema.test.ts`
Expected: FAIL, because the tables do not exist ("no such table").

- [ ] **Step 3: Write the migration**

The tag rebuild has a detail worth knowing. With foreign keys switched on, which D1 always does, the database records a broken reference for every `sim_tags` and `tap_passes` row the moment the old `tags` table is dropped, and renaming the new table does not clear those records. So the rows that point at `tags` are moved out of the way during the swap and put back afterwards. Doing it in the textbook order instead fails at the end with "FOREIGN KEY constraint failed".

```sql file=migrations/0002_records.sql
-- People, providers, homes, systems, logs, photos and sign-in (spec section 6).
-- The invites table arrives in Phase 3 and ai_usage in Phase 4, with the features that use them.
--
-- Lists of allowed words such as log types and grant scopes are not written as CHECK rules here.
-- SQLite cannot change a CHECK rule without rebuilding the table, and these lists will grow.
-- The program only ever writes the words its TypeScript types allow.

CREATE TABLE people (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE CHECK (email = lower(trim(email))),
  name TEXT,
  phone TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE providers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  phone TEXT,
  created_at INTEGER NOT NULL
);

-- role is 'owner' or 'tech'.
CREATE TABLE provider_members (
  provider_id TEXT NOT NULL REFERENCES providers (id),
  person_id TEXT NOT NULL REFERENCES people (id),
  role TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (provider_id, person_id)
);
-- Stage 0: a person works for at most one provider. This is an index rather than part of the
-- table so a later migration can drop it without rebuilding the table.
CREATE UNIQUE INDEX provider_members_one_provider ON provider_members (person_id);

-- A home. It has no owner until the homeowner claims it (Phase 3).
CREATE TABLE places (
  id TEXT PRIMARY KEY,
  label TEXT,
  owner_person_id TEXT REFERENCES people (id),
  created_by_provider_id TEXT NOT NULL REFERENCES providers (id),
  created_at INTEGER NOT NULL,
  claimed_at INTEGER
);

-- Kinds of system. A system points at one exact row, so a later version never changes it.
CREATE TABLE kinds (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  version INTEGER NOT NULL,
  name TEXT NOT NULL,
  definition TEXT NOT NULL CHECK (json_valid(definition)),
  created_at INTEGER NOT NULL,
  UNIQUE (slug, version)
);

-- The file itself is in R2 under the same id. bytes is its size.
CREATE TABLE photos (
  id TEXT PRIMARY KEY,
  uploaded_by_person_id TEXT NOT NULL REFERENCES people (id),
  bytes INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

-- One system. service_provider_id is the provider that holds the service button.
CREATE TABLE things (
  id TEXT PRIMARY KEY,
  place_id TEXT NOT NULL REFERENCES places (id),
  kind_id TEXT NOT NULL REFERENCES kinds (id),
  name TEXT NOT NULL,
  details TEXT NOT NULL CHECK (json_valid(details)),
  unit_photo_id TEXT NOT NULL REFERENCES photos (id),
  label_photo_id TEXT REFERENCES photos (id),
  service_provider_id TEXT REFERENCES providers (id),
  created_by_provider_id TEXT NOT NULL REFERENCES providers (id),
  created_at INTEGER NOT NULL
);

-- Rebuild tags so that thing_id must name a real system. SQLite cannot add a foreign key to an
-- existing table, so a new table is made, the rows are copied, and it takes the old one's place.
-- Every tag, every counter and every simulated chip counter is kept. Unexpired tap passes are
-- dropped, which only means the next tap issues a new one. The tag link format and key
-- derivation are not touched.
CREATE TABLE tags_new (
  uid TEXT PRIMARY KEY CHECK (length(uid) = 14),
  key_version INTEGER NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('simulated', 'hand', 'factory')),
  status TEXT NOT NULL DEFAULT 'blank' CHECK (status IN ('blank', 'active', 'retired')),
  last_counter INTEGER NOT NULL DEFAULT 0,
  thing_id TEXT REFERENCES things (id),
  created_at INTEGER NOT NULL,
  -- A blank tag is linked to nothing. An active tag is linked to a system.
  CHECK (status != 'blank' OR thing_id IS NULL),
  CHECK (status != 'active' OR thing_id IS NOT NULL)
);
INSERT INTO tags_new (uid, key_version, source, status, last_counter, thing_id, created_at)
  SELECT uid, key_version, source, status, last_counter, thing_id, created_at FROM tags;
-- The database checks every row that points at tags as the old table is dropped, so those rows
-- are moved out of the way during the swap and the chip counters are put back afterwards.
CREATE TABLE sim_tags_saved AS SELECT uid, counter FROM sim_tags;
DELETE FROM sim_tags;
DELETE FROM tap_passes;
DROP TABLE tags;
ALTER TABLE tags_new RENAME TO tags;
INSERT INTO sim_tags (uid, counter) SELECT uid, counter FROM sim_tags_saved;
DROP TABLE sim_tags_saved;
-- A system has at most one active tag. A retired tag may still name the system it was on.
CREATE UNIQUE INDEX tags_one_active_per_thing ON tags (thing_id) WHERE status = 'active';

-- A provider's relationship with a system. scope is 'service' and granted_by is 'setup' in Stage 0.
CREATE TABLE grants (
  id TEXT PRIMARY KEY,
  thing_id TEXT NOT NULL REFERENCES things (id),
  provider_id TEXT NOT NULL REFERENCES providers (id),
  scope TEXT NOT NULL,
  granted_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  revoked_at INTEGER
);
CREATE INDEX grants_by_thing ON grants (thing_id);

-- The history of a system. type is 'setup', 'visit', 'service_request' or 'correction'.
CREATE TABLE logs (
  id TEXT PRIMARY KEY,
  thing_id TEXT NOT NULL REFERENCES things (id),
  type TEXT NOT NULL,
  author_person_id TEXT NOT NULL REFERENCES people (id),
  author_provider_id TEXT REFERENCES providers (id),
  raw_note TEXT,
  card TEXT NOT NULL CHECK (json_valid(card)),
  photo_ids TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(photo_ids)),
  verified_on_site INTEGER NOT NULL CHECK (verified_on_site IN (0, 1)),
  tap_started_at INTEGER,
  corrects_log_id TEXT REFERENCES logs (id),
  created_at INTEGER NOT NULL,
  -- A correction always says which entry it corrects, and only a correction does.
  CHECK ((type = 'correction') = (corrects_log_id IS NOT NULL))
);
CREATE INDEX logs_by_thing ON logs (thing_id, created_at);

-- Logs are append-only. No code path can change or remove history (spec section 6).
CREATE TRIGGER logs_no_update BEFORE UPDATE ON logs
BEGIN
  SELECT RAISE(ABORT, 'logs are append-only');
END;
CREATE TRIGGER logs_no_delete BEFORE DELETE ON logs
BEGIN
  SELECT RAISE(ABORT, 'logs are append-only');
END;

-- Sign-in codes (spec section 8.1). Only a hash of the code is stored.
CREATE TABLE login_codes (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  used_at INTEGER
);
CREATE INDEX login_codes_by_email ON login_codes (email, created_at);

-- Signed-in browsers. Only a hash of the cookie token is stored.
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES people (id),
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

-- Kinds at version 1. All six show the same four fields. The ids are fixed so every
-- environment uses the same ones.
INSERT INTO kinds (id, slug, version, name, definition, created_at)
  SELECT column1, column2, 1, column3,
    '{"fields":[{"key":"manufacturer","label":"Manufacturer"},{"key":"model","label":"Model"},{"key":"serial","label":"Serial number"},{"key":"year_made","label":"Year made"}]}',
    CAST(strftime('%s', 'now') AS INTEGER) * 1000
  FROM (VALUES
    ('e339d82b-e00f-428a-b941-4aa1a474ffc2', 'furnace', 'Furnace'),
    ('c8f16570-f6bb-4752-9084-1eb5e814e717', 'air_conditioner', 'Air conditioner'),
    ('dbfdeee2-dc00-4768-86da-d01780d9be2e', 'heat_pump', 'Heat pump'),
    ('35c4ffd8-dc09-4260-98be-36514cd87472', 'water_heater', 'Water heater'),
    ('15af3a16-6aaa-4599-bb64-0cbec17a1bdf', 'boiler', 'Boiler'),
    ('eef3de5f-d8d2-4b4c-9f83-4fba86349a3b', 'other', 'Other'));
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- test/records-schema.test.ts`
Expected: PASS, 9 tests.

Run: `npm test`
Expected: FAIL, 3 tests in `test/tap.test.ts`, each with "FOREIGN KEY constraint failed". They link tags to systems that do not exist, which the database now refuses.

- [ ] **Step 5: Update the tap tests**

```ts file=test/tap.test.ts
import { env } from "cloudflare:workers";
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import app from "../src/index";
import { bytesToHex, hexToBytes } from "../src/bytes";
import type { AppEnv } from "../src/env";
import { deriveTagKey } from "../src/tags/keys";
import { formatTagLink } from "../src/tags/link";
import { readTapPass } from "../src/tags/pass";
import { getTag, registerTag } from "../src/tags/registry";
import { expectedMac } from "../src/tags/sun";
import { addProviderWithThing } from "./seed";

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

// Answers whether a request carries an unexpired pass for a tag, using the same check every page uses.
const probe = new Hono<AppEnv>().get("/probe/:uid", async (c) =>
  c.text((await readTapPass(c, c.req.param("uid"))) ? "pass" : "none"),
);
async function hasPass(uid: string, cookie?: string): Promise<boolean> {
  const res = await probe.request(`/probe/${uid}`, { headers: cookie ? { cookie } : {} }, env);
  return (await res.text()) === "pass";
}

/** An active tag on a real system, with its own address for the rate limiter. */
async function activeTag(): Promise<{ uid: string; ip: string; thingId: string }> {
  serial += 1;
  const { tagUid, thingId } = await addProviderWithThing();
  return { uid: tagUid, ip: `10.0.0.${serial}`, thingId };
}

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
    expect(await hasPass(uid, tapCookie(res)!)).toBe(true);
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
    const { uid, ip, thingId } = await activeTag();
    const res = await get(await signedLink(uid, 1), ip);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(`/s/${thingId}`);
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
    expect(await hasPass(a.uid, cookie)).toBe(true);
    expect(await hasPass(b.uid, cookie)).toBe(false);
  });

  it("stops working once it has expired", async () => {
    const { uid, ip } = await newTag();
    const cookie = tapCookie(await get(await signedLink(uid, 1), ip))!;
    await env.DB.prepare("UPDATE tap_passes SET expires_at = ? WHERE tag_uid = ?").bind(Date.now() - 1, uid).run();
    expect(await hasPass(uid, cookie)).toBe(false);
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

describe("more tap outcomes", () => {
  it("sends security headers", async () => {
    const { uid, ip } = await newTag();
    const res = await get(await signedLink(uid, 1), ip);
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(res.headers.get("strict-transport-security")).toContain("max-age");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
  });

  it("sends an active tag reached by a QR link to its page with no pass", async () => {
    const { uid, ip, thingId } = await activeTag();
    const res = await get(formatTagLink(BASE, uid), ip);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(`/s/${thingId}`);
    expect(tapCookie(res)).toBeNull();
  });

  it("sends an active tag with a wrong signature to its page with no pass", async () => {
    const { uid, ip, thingId } = await activeTag();
    const res = await get(formatTagLink(BASE, uid, 3, "0000000000000000"), ip);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(`/s/${thingId}`);
    expect(tapCookie(res)).toBeNull();
    expect((await getTag(env.DB, uid))?.last_counter).toBe(0);
  });

  it("marks the cookie Secure in demo but not in local", async () => {
    const demo = await newTag();
    const link = (await signedLink(demo.uid, 1)).replace(BASE, "https://localhost");
    const res = await app.request(link, { headers: { "cf-connecting-ip": demo.ip } }, { ...env, ENV: "demo" });
    expect(res.headers.get("set-cookie")).toMatch(/Secure/i);

    const local = await newTag();
    const res2 = await get(await signedLink(local.uid, 1), local.ip);
    expect(res2.headers.get("set-cookie")).not.toMatch(/Secure/i);
  });

  it("gives a pass to only one of two simultaneous requests with the same link", async () => {
    const { uid, ip } = await newTag();
    const link = await signedLink(uid, 1);
    const results = await Promise.all([get(link, ip), get(link, ip)]);
    expect(results.filter((res) => tapCookie(res) !== null)).toHaveLength(1);
  });
});
```

- [ ] **Step 6: Add the new bindings and regenerate the types**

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
    "TAP_PASS_MINUTES": "30",
    // Resend's test sender. It delivers only to the address the Resend account was created with.
    // Phase 3 replaces it with an address on our own domain.
    "EMAIL_FROM": "Home systems demo <onboarding@resend.dev>"
  },
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "tap-local",
      "database_id": "00000000-0000-0000-0000-000000000000",
      "migrations_dir": "migrations"
    }
  ],
  "r2_buckets": [{ "binding": "PHOTOS", "bucket_name": "tap-local-photos" }],
  // namespace_id must be unique in the Cloudflare account, or limits are shared with other Workers.
  "ratelimits": [
    { "name": "TAP_LIMITER", "namespace_id": "424001", "simple": { "limit": 30, "period": 60 } },
    { "name": "SIGNIN_LIMITER", "namespace_id": "424002", "simple": { "limit": 5, "period": 60 } },
    { "name": "PHOTO_LIMITER", "namespace_id": "424003", "simple": { "limit": 20, "period": 60 } }
  ],
  // Bindings and variables are not inherited by environments, so they are repeated here.
  "env": {
    "demo": {
      "vars": {
        "ENV": "demo",
        "TAP_PASS_MINUTES": "30",
        "EMAIL_FROM": "Home systems demo <onboarding@resend.dev>"
      },
      "d1_databases": [
        {
          "binding": "DB",
          "database_name": "tap-demo",
          "database_id": "702e6b68-2da5-47a9-8bda-aa87a9a53986",
          "migrations_dir": "migrations"
        }
      ],
      "r2_buckets": [{ "binding": "PHOTOS", "bucket_name": "tap-demo-photos" }],
      "ratelimits": [
        { "name": "TAP_LIMITER", "namespace_id": "424001", "simple": { "limit": 30, "period": 60 } },
        { "name": "SIGNIN_LIMITER", "namespace_id": "424002", "simple": { "limit": 5, "period": 60 } },
        { "name": "PHOTO_LIMITER", "namespace_id": "424003", "simple": { "limit": 20, "period": 60 } }
      ]
    }
  }
}
```

```bash
npm run types
```

Expected: `worker-configuration.d.ts` now lists `PHOTOS: R2Bucket`, `SIGNIN_LIMITER: RateLimit`, `PHOTO_LIMITER: RateLimit` and `EMAIL_FROM`.

- [ ] **Step 7: Run every test and the type check**

Run: `npm test`
Expected: PASS, 107 tests.

Run: `npm run typecheck`
Expected: exits 0.

- [ ] **Step 8: Apply the migration to this computer's database**

The local database may hold simulated tags from Phase 1. This is the same rebuild the demo database will get in Task 12.

```bash
npx wrangler d1 migrations apply DB --local
```

Expected: lists `0002_records.sql` with a ✅.

```bash
npx wrangler d1 execute DB --local --command "SELECT count(*) AS tags, (SELECT count(*) FROM sim_tags) AS chips, (SELECT count(*) FROM kinds) AS kinds FROM tags"
```

Expected: `tags` and `chips` are the same numbers as before the migration, and `kinds` is 6.

- [ ] **Step 9: Commit**

```bash
git add migrations/0002_records.sql test/seed.ts test/records-schema.test.ts test/tap.test.ts wrangler.jsonc worker-configuration.d.ts
git commit -m "Add records tables, link tags to systems by foreign key, add photo and limiter bindings"
```

---

### Task 3: Sending email

**Files:**
- Create: `src/email.ts`, `test/email.test.ts`
- Modify: `src/env.ts`

**Interfaces:**
- Produces: `type Email = { to: string; subject: string; text: string }` and `sendEmail(env: Pick<Bindings, "ENV" | "EMAIL_FROM" | "RESEND_API_KEY">, email: Email): Promise<boolean>`. Locally it prints one JSON line, `{"event":"email",...}`, and sends nothing. Elsewhere it posts to `https://api.resend.com/emails`. It never throws. It returns false when the email was not accepted.

- [ ] **Step 1: Write the failing test**

```ts file=test/email.test.ts
import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sendEmail } from "../src/email";

const email = { to: "tech@example.com", subject: "123456 is your sign-in code", text: "Your code is 123456." };
const demo = { ENV: "demo", EMAIL_FROM: env.EMAIL_FROM, RESEND_API_KEY: "re_test_key" };

afterEach(() => vi.restoreAllMocks());

describe("sendEmail (spec section 4.5)", () => {
  it("prints the email locally and sends nothing", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    expect(await sendEmail(env, email)).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(JSON.parse(logSpy.mock.calls[0][0] as string)).toEqual({ event: "email", ...email });
  });

  it("posts to Resend outside local", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('{"id":"abc"}', { status: 200 }));
    expect(await sendEmail(demo, email)).toBe(true);

    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer re_test_key");
    expect(JSON.parse(init.body as string)).toEqual({
      from: "Home systems demo <onboarding@resend.dev>",
      to: email.to,
      subject: email.subject,
      text: email.text,
    });
  });

  it("reports a refusal from Resend as not sent, without logging the email itself", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('{"message":"not allowed"}', { status: 403 }));
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await sendEmail(demo, email)).toBe(false);
    const logged = String(errorSpy.mock.calls[0][0]);
    expect(logged).toContain("not allowed");
    expect(logged).not.toContain("123456");
  });

  it("reports a network failure as not sent", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await sendEmail(demo, email)).toBe(false);
  });

  it("does not try to send without an API key", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await sendEmail({ ...demo, RESEND_API_KEY: undefined }, email)).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- test/email.test.ts`
Expected: FAIL, because `../src/email` does not exist.

- [ ] **Step 3: Write the implementation**

```ts file=src/env.ts
/**
 * Everything the program receives from its environment (spec section 4.5).
 *
 * Bindings and settings declared in wrangler.jsonc come from the `Env` type that `npm run types`
 * writes to worker-configuration.d.ts, so this file cannot drift from the configuration. Secrets
 * are not declared in wrangler.jsonc, so they are listed here, optional because any may be unset.
 */
export type Bindings = Omit<Env, "ENV" | "TAG_MASTER_V0" | "ADMIN_TOKEN"> & {
  /** A plain string on purpose: any value other than "local" or "demo" counts as production. */
  ENV: string;
  /** Optional. When unset, tag links use the address the request came in on. */
  TAG_LINK_BASE?: string;
  TAG_MASTER_V0?: string;
  ADMIN_TOKEN?: string;
  /** Sends email in demo and production. Not needed locally, where emails are printed instead. */
  RESEND_API_KEY?: string;
};

/** Test keys and the simulator exist only here. Any other value, including a missing or mistyped one, counts as production. */
export function isTestEnv(env: Pick<Bindings, "ENV">): boolean {
  return env.ENV === "local" || env.ENV === "demo";
}

export type AppEnv = { Bindings: Bindings };
```

```ts file=src/email.ts
// Sending email (spec sections 4.3 and 4.5). Locally, emails are printed to the terminal instead
// of being sent. Elsewhere they go to Resend with one plain HTTPS request.

import type { Bindings } from "./env";

export type Email = { to: string; subject: string; text: string };

/** True when the email was handed over for delivery. Never throws. */
export async function sendEmail(env: Pick<Bindings, "ENV" | "EMAIL_FROM" | "RESEND_API_KEY">, email: Email): Promise<boolean> {
  if (env.ENV === "local") {
    console.log(JSON.stringify({ event: "email", ...email }));
    return true;
  }
  if (!env.RESEND_API_KEY) {
    console.error(JSON.stringify({ event: "email_failed", reason: "RESEND_API_KEY is not set" }));
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: email.to, subject: email.subject, text: email.text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return true;
    // Resend's reply says why, for example a sender address it does not accept. It never holds our text.
    console.error(JSON.stringify({ event: "email_failed", status: res.status, reply: (await res.text()).slice(0, 300) }));
  } catch (error) {
    console.error(JSON.stringify({ event: "email_failed", message: String(error) }));
  }
  return false;
}
```

- [ ] **Step 4: Run every test and the type check**

Run: `npm test`
Expected: PASS, 112 tests, including 5 in `test/email.test.ts`.

Run: `npm run typecheck`
Expected: exits 0.

- [ ] **Step 5: Commit**

```bash
git add src/env.ts src/email.ts test/email.test.ts
git commit -m "Add email sending through Resend, printed instead on this computer"
```

---

### Task 4: Sign-in codes and sessions

**Files:**
- Create: `src/signin/codes.ts`, `src/signin/session.ts`, `test/signin-codes.test.ts`

**Interfaces:**
- Produces, from `src/signin/codes.ts`: `normalizeEmail(raw): string | null`, `createLoginCode(db, email): Promise<{ id; code } | null>` (null when 3 codes were made for that address in 15 minutes), `deleteLoginCode(db, id)`, and `checkLoginCode(db, email, typed): Promise<"ok" | "wrong" | "dead">`.
- Produces, from `src/signin/session.ts`: `type SignedIn = { personId; email; name: string | null; providerId: string | null }`, `findOrCreatePerson(db, email)`, `createSession(db, personId): Promise<string>` (returns the token, and tests use it to sign someone in), `startSession(c, personId)`, `signedIn(c): Promise<SignedIn | null>`, `endSession(c)`.

- [ ] **Step 1: Write the failing test**

```ts file=test/signin-codes.test.ts
import { env } from "cloudflare:workers";
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import type { AppEnv } from "../src/env";
import { checkLoginCode, createLoginCode, normalizeEmail } from "../src/signin/codes";
import { createSession, endSession, findOrCreatePerson, signedIn } from "../src/signin/session";
import { addPerson, addProvider } from "./seed";

let serial = 0;
const newEmail = () => `codes${++serial}@example.com`;
const wrongCode = (code: string) => String((Number(code) + 1) % 1_000_000).padStart(6, "0");

describe("normalizeEmail", () => {
  it("trims and lowercases an address", () => {
    expect(normalizeEmail("  Tech@Example.COM ")).toBe("tech@example.com");
  });

  it("rejects text that is not an address", () => {
    for (const bad of ["", "tech", "tech@", "@example.com", "tech@example", "a b@example.com"]) {
      expect(normalizeEmail(bad)).toBeNull();
    }
  });
});

describe("sign-in codes (spec sections 8.1 and 13)", () => {
  it("makes a 6-digit code and stores only its hash", async () => {
    const email = newEmail();
    const made = await createLoginCode(env.DB, email);
    expect(made?.code).toMatch(/^\d{6}$/);
    const row = await env.DB.prepare("SELECT code_hash FROM login_codes WHERE id = ?").bind(made!.id).first<{ code_hash: string }>();
    expect(row?.code_hash).toMatch(/^[0-9A-F]{64}$/);
    expect(row?.code_hash).not.toContain(made!.code);
  });

  it("accepts the right code once, and refuses it when reused", async () => {
    const email = newEmail();
    const { code } = (await createLoginCode(env.DB, email))!;
    expect(await checkLoginCode(env.DB, email, code)).toBe("ok");
    expect(await checkLoginCode(env.DB, email, code)).toBe("dead");
  });

  it("accepts the code with spaces around it", async () => {
    const email = newEmail();
    const { code } = (await createLoginCode(env.DB, email))!;
    expect(await checkLoginCode(env.DB, email, ` ${code.slice(0, 3)} ${code.slice(3)} `)).toBe("ok");
  });

  it("refuses a wrong code", async () => {
    const email = newEmail();
    const { code } = (await createLoginCode(env.DB, email))!;
    expect(await checkLoginCode(env.DB, email, wrongCode(code))).toBe("wrong");
    expect(await checkLoginCode(env.DB, email, "abc")).toBe("wrong");
    expect(await checkLoginCode(env.DB, email, code)).toBe("ok");
  });

  it("kills a code after 5 wrong tries, even if the right one comes next", async () => {
    const email = newEmail();
    const { code } = (await createLoginCode(env.DB, email))!;
    for (let i = 0; i < 4; i++) expect(await checkLoginCode(env.DB, email, wrongCode(code))).toBe("wrong");
    expect(await checkLoginCode(env.DB, email, wrongCode(code))).toBe("dead");
    expect(await checkLoginCode(env.DB, email, code)).toBe("dead");
  });

  it("refuses an expired code", async () => {
    const email = newEmail();
    const { id, code } = (await createLoginCode(env.DB, email))!;
    await env.DB.prepare("UPDATE login_codes SET expires_at = ? WHERE id = ?").bind(Date.now() - 1, id).run();
    expect(await checkLoginCode(env.DB, email, code)).toBe("dead");
  });

  it("accepts only the newest code for an address", async () => {
    const email = newEmail();
    const first = (await createLoginCode(env.DB, email))!;
    const second = (await createLoginCode(env.DB, email))!;
    if (first.code !== second.code) expect(await checkLoginCode(env.DB, email, first.code)).toBe("wrong");
    expect(await checkLoginCode(env.DB, email, second.code)).toBe("ok");
  });

  it("says dead when no code was ever sent", async () => {
    expect(await checkLoginCode(env.DB, newEmail(), "123456")).toBe("dead");
  });

  it("makes at most 3 codes per address in 15 minutes", async () => {
    const email = newEmail();
    for (let i = 0; i < 3; i++) expect(await createLoginCode(env.DB, email)).not.toBeNull();
    expect(await createLoginCode(env.DB, email)).toBeNull();
    expect(await createLoginCode(env.DB, newEmail())).not.toBeNull();

    await env.DB.prepare("UPDATE login_codes SET created_at = created_at - ? WHERE email = ?").bind(16 * 60_000, email).run();
    expect(await createLoginCode(env.DB, email)).not.toBeNull();
  });
});

describe("people and sessions", () => {
  // A one-route app that reports who is signed in, using the same check every page uses.
  const probe = new Hono<AppEnv>()
    .get("/who", async (c) => c.json(await signedIn(c)))
    .get("/out", async (c) => {
      await endSession(c);
      return c.text("out");
    });
  const who = (token: string) => probe.request("/who", { headers: { cookie: `sid=${token}` } }, env);

  it("creates a person on first sign-in and finds the same one after", async () => {
    const email = newEmail();
    const first = await findOrCreatePerson(env.DB, email);
    expect(first.name).toBeNull();
    expect((await findOrCreatePerson(env.DB, email)).id).toBe(first.id);
  });

  it("knows who a session belongs to and which provider they work for", async () => {
    const providerId = await addProvider();
    const tech = await addPerson({ id: providerId, role: "tech" });
    const res = await who(await createSession(env.DB, tech.id));
    expect(await res.json()).toEqual({ personId: tech.id, email: tech.email, name: "Test person", providerId });
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("stores only a hash of the session token", async () => {
    const person = await addPerson();
    const token = await createSession(env.DB, person.id);
    const row = await env.DB.prepare("SELECT token_hash FROM sessions WHERE person_id = ?").bind(person.id).first<{ token_hash: string }>();
    expect(row?.token_hash).not.toBe(token);
  });

  it("renews a session used after more than a day, for another 90 days", async () => {
    const person = await addPerson();
    const token = await createSession(env.DB, person.id);
    await env.DB.prepare("UPDATE sessions SET last_seen_at = last_seen_at - ? WHERE person_id = ?").bind(2 * 86_400_000, person.id).run();

    const res = await who(token);
    expect(res.headers.get("set-cookie")).toMatch(/sid=[0-9A-F]{64}; Max-Age=7776000; Path=\/; HttpOnly; SameSite=Lax/);
    const row = await env.DB.prepare("SELECT expires_at FROM sessions WHERE person_id = ?").bind(person.id).first<{ expires_at: number }>();
    expect(row!.expires_at).toBeGreaterThan(Date.now() + 89 * 86_400_000);
  });

  it("treats an expired or unknown session as signed out", async () => {
    const person = await addPerson();
    const token = await createSession(env.DB, person.id);
    await env.DB.prepare("UPDATE sessions SET expires_at = ? WHERE person_id = ?").bind(Date.now() - 1, person.id).run();
    expect(await (await who(token)).json()).toBeNull();
    expect(await (await who("0".repeat(64))).json()).toBeNull();
  });

  it("ends a session", async () => {
    const person = await addPerson();
    const token = await createSession(env.DB, person.id);
    const res = await probe.request("/out", { headers: { cookie: `sid=${token}` } }, env);
    expect(res.headers.get("set-cookie")).toMatch(/sid=;/);
    expect(await (await who(token)).json()).toBeNull();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- test/signin-codes.test.ts`
Expected: FAIL, because `../src/signin/codes` does not exist.

- [ ] **Step 3: Write the implementation**

```ts file=src/signin/codes.ts
// Sign-in codes (spec sections 8.1 and 11): 6 digits, 10 minutes, 5 tries, at most 3 per email
// address in 15 minutes. Only a hash of each code is stored.

import { sha256Hex, timingSafeEqual } from "../bytes";

const CODE_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const CODES_PER_WINDOW = 3;
const WINDOW_MINUTES = 15;
const encoder = new TextEncoder();

/** Lowercased and trimmed, or null when it does not look like an email address. */
export function normalizeEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

/** Six digits, each of the million codes equally likely. */
function sixDigits(): string {
  // The largest multiple of 1,000,000 below 2^32. Rejecting values above it removes the bias of %.
  const limit = 4_294_000_000;
  let n: number;
  do n = crypto.getRandomValues(new Uint32Array(1))[0];
  while (n >= limit);
  return String(n % 1_000_000).padStart(6, "0");
}

const hashCode = (id: string, code: string) => sha256Hex(`${id}:${code}`);

/**
 * Makes a new code for this address, or returns null if 3 were made in the last 15 minutes.
 * The count and the insert are one statement, so two requests at once cannot both slip under the limit.
 */
export async function createLoginCode(db: D1Database, email: string): Promise<{ id: string; code: string } | null> {
  const now = Date.now();
  const windowStart = now - WINDOW_MINUTES * 60_000;
  const id = crypto.randomUUID();
  const code = sixDigits();

  const [, inserted] = await db.batch([
    // Codes older than the window can never count or work again, so they are cleared out.
    db.prepare("DELETE FROM login_codes WHERE created_at <= ?").bind(windowStart),
    db
      .prepare(
        `INSERT INTO login_codes (id, email, code_hash, created_at, expires_at)
         SELECT ?1, ?2, ?3, ?4, ?5
         WHERE (SELECT count(*) FROM login_codes WHERE email = ?2 AND created_at > ?6) < ?7`,
      )
      .bind(id, email, await hashCode(id, code), now, now + CODE_MINUTES * 60_000, windowStart, CODES_PER_WINDOW),
  ]);
  return inserted.meta.changes === 1 ? { id, code } : null;
}

/** Removes a code that could not be emailed, so it does not count against the limit. */
export async function deleteLoginCode(db: D1Database, id: string): Promise<void> {
  await db.prepare("DELETE FROM login_codes WHERE id = ?").bind(id).run();
}

export type CodeResult = "ok" | "wrong" | "dead";

/**
 * Checks a typed code against the newest code sent to this address.
 * "dead" means there is no usable code: none was sent, it expired, it was used, or it had 5 tries.
 * Each try uses up an attempt before the comparison, so guesses sent at once cannot get extra tries.
 */
export async function checkLoginCode(db: D1Database, email: string, typed: string): Promise<CodeResult> {
  const now = Date.now();
  const row = await db
    .prepare(
      `UPDATE login_codes SET attempts = attempts + 1
       WHERE id = (SELECT id FROM login_codes WHERE email = ?1 ORDER BY created_at DESC, rowid DESC LIMIT 1)
         AND used_at IS NULL AND expires_at > ?2 AND attempts < ?3
       RETURNING id, code_hash, attempts`,
    )
    .bind(email, now, MAX_ATTEMPTS)
    .first<{ id: string; code_hash: string; attempts: number }>();
  if (!row) return "dead";

  const code = typed.replace(/\s/g, "");
  const right =
    /^\d{6}$/.test(code) &&
    timingSafeEqual(encoder.encode(await hashCode(row.id, code)), encoder.encode(row.code_hash));
  if (!right) return row.attempts >= MAX_ATTEMPTS ? "dead" : "wrong";

  const used = await db
    .prepare("UPDATE login_codes SET used_at = ? WHERE id = ? AND used_at IS NULL")
    .bind(now, row.id)
    .run();
  return used.meta.changes === 1 ? "ok" : "dead";
}
```

```ts file=src/signin/session.ts
// Sessions (spec section 8.1): a cookie named sid that lasts 90 days and is renewed on use.
// Only a hash of the cookie token is stored.

import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import { randomToken, sha256Hex } from "../bytes";
import { clearAppCookie, setAppCookie } from "../cookies";
import type { AppEnv } from "../env";

const COOKIE = "sid";
const DAY = 86_400_000;
const SESSION_DAYS = 90;

/** The signed-in person. providerId is the provider they work for, or null. */
export type SignedIn = { personId: string; email: string; name: string | null; providerId: string | null };

/** The person with this address, created on first sign-in. */
export async function findOrCreatePerson(db: D1Database, email: string): Promise<{ id: string; name: string | null }> {
  await db
    .prepare("INSERT INTO people (id, email, created_at) VALUES (?, ?, ?) ON CONFLICT (email) DO NOTHING")
    .bind(crypto.randomUUID(), email, Date.now())
    .run();
  return (await db.prepare("SELECT id, name FROM people WHERE email = ?").bind(email).first<{ id: string; name: string | null }>())!;
}

/** Stores a new session and returns its token. Tests use this directly to sign someone in. */
export async function createSession(db: D1Database, personId: string): Promise<string> {
  const token = randomToken();
  const now = Date.now();
  await db.batch([
    // Expired sessions are useless, so each new one clears them out.
    db.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(now),
    db
      .prepare("INSERT INTO sessions (token_hash, person_id, created_at, last_seen_at, expires_at) VALUES (?, ?, ?, ?, ?)")
      .bind(await sha256Hex(token), personId, now, now, now + SESSION_DAYS * DAY),
  ]);
  return token;
}

export async function startSession(c: Context<AppEnv>, personId: string): Promise<void> {
  setAppCookie(c, COOKIE, await createSession(c.env.DB, personId), SESSION_DAYS * 86_400);
}

/** The signed-in person for this request, or null. Renews the 90 days at most once a day, so most requests write nothing. */
export async function signedIn(c: Context<AppEnv>): Promise<SignedIn | null> {
  const token = getCookie(c, COOKIE);
  if (!token) return null;
  const hash = await sha256Hex(token);
  const now = Date.now();

  const row = await c.env.DB.prepare(
    `SELECT p.id AS personId, p.email, p.name, m.provider_id AS providerId, s.last_seen_at
     FROM sessions s
     JOIN people p ON p.id = s.person_id
     LEFT JOIN provider_members m ON m.person_id = p.id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
  )
    .bind(hash, now)
    .first<SignedIn & { last_seen_at: number }>();
  if (!row) return null;

  if (now - row.last_seen_at > DAY) {
    await c.env.DB.prepare("UPDATE sessions SET last_seen_at = ?, expires_at = ? WHERE token_hash = ?")
      .bind(now, now + SESSION_DAYS * DAY, hash)
      .run();
    setAppCookie(c, COOKIE, token, SESSION_DAYS * 86_400);
  }
  const { last_seen_at: _, ...person } = row;
  return person;
}

export async function endSession(c: Context<AppEnv>): Promise<void> {
  const token = getCookie(c, COOKIE);
  if (token) await c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256Hex(token)).run();
  clearAppCookie(c, COOKIE);
}
```

- [ ] **Step 4: Run every test and the type check**

Run: `npm test`
Expected: PASS, 129 tests, including 17 in `test/signin-codes.test.ts`.

Run: `npm run typecheck`
Expected: exits 0.

- [ ] **Step 5: Commit**

```bash
git add src/signin/codes.ts src/signin/session.ts test/signin-codes.test.ts
git commit -m "Add sign-in codes with attempt and rate limits, and 90-day sessions"
```

---

### Task 5: Sign-in pages

Change recorded during execution (2026-11-26): the task review found that a tab or newline after the first slash of the return address turned it into a link to another site. `safeNext` now refuses control characters, and the test covers both cases.

**Files:**
- Create: `src/signin/routes.tsx`, `test/browser.ts`, `test/signin.test.ts`
- Modify: `src/index.tsx`

**Interfaces:**
- Consumes: Task 3's `sendEmail`, Task 4's codes and sessions.
- Produces: `signinRoutes` with `GET /signin`, `POST /signin`, `POST /signin/code`, `GET /signin/name`, `POST /signin/name` and `POST /signout`. Also `safeNext(raw): string` and `signInLink(next): string`, which later pages use for their "Sign in" buttons.
- Produces, in `test/browser.ts`: `BASE`, `class Browser` (`get`, `post`, `send`, and a `cookies` map), `signedInAs(personId): Promise<Browser>`, and `codeSentTo(logSpy, to): string`, which reads the code from the email printed locally.

- [ ] **Step 1: Write the failing test**

```ts file=test/browser.ts
// A small stand-in for a phone's browser in tests: it keeps cookies between requests, sends forms
// from this site's own address, and has its own connection address so rate limits never mix.

import { env } from "cloudflare:workers";
import type { MockInstance } from "vitest";
import app from "../src/index";
import { createSession } from "../src/signin/session";

export const BASE = "http://localhost";
let serial = 0;

export class Browser {
  cookies = new Map<string, string>();
  ip: string;

  constructor(
    public bindings: object = env,
    public base: string = BASE,
  ) {
    serial += 1;
    this.ip = `10.200.${Math.floor(serial / 250)}.${serial % 250}`;
  }

  get(path: string): Promise<Response> {
    return this.send(path, {});
  }

  post(path: string, fields: Record<string, string>): Promise<Response> {
    return this.send(path, {
      method: "POST",
      body: new URLSearchParams(fields),
      headers: { "content-type": "application/x-www-form-urlencoded", origin: this.base },
    });
  }

  async send(path: string, init: RequestInit): Promise<Response> {
    const headers = new Headers(init.headers);
    headers.set("cf-connecting-ip", this.ip);
    if (this.cookies.size) headers.set("cookie", [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "));
    const url = path.startsWith("http") ? path : this.base + path;
    const res = await app.request(url, { ...init, headers }, this.bindings);
    for (const line of res.headers.getSetCookie()) {
      const [pair, ...attributes] = line.split(";");
      const [name, value] = pair.split("=");
      if (!value || /max-age=0/i.test(attributes.join(";"))) this.cookies.delete(name.trim());
      else this.cookies.set(name.trim(), value);
    }
    return res;
  }
}

/** A browser that is already signed in as this person. */
export async function signedInAs(personId: string): Promise<Browser> {
  const browser = new Browser();
  browser.cookies.set("sid", await createSession(env.DB, personId));
  return browser;
}

/** The code in the newest email printed for this address. Needs a spy on console.log. */
export function codeSentTo(logSpy: MockInstance, to: string): string {
  for (const [line] of [...logSpy.mock.calls].reverse()) {
    try {
      const email = JSON.parse(String(line));
      if (email.event === "email" && email.to === to) return email.text.match(/\d{6}/)[0];
    } catch {
      // Not an email line.
    }
  }
  throw new Error(`no email was printed for ${to}`);
}
```

```ts file=test/signin.test.ts
import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { Browser, codeSentTo, signedInAs } from "./browser";
import { addPerson } from "./seed";

let logSpy: MockInstance;
beforeEach(() => {
  logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

let serial = 0;
const newEmail = () => `signin${++serial}@example.com`;

describe("sign-in pages (spec section 8.1)", () => {
  it("asks for an email address", async () => {
    const page = await (await new Browser().get("/signin")).text();
    expect(page).toContain('type="email"');
    expect(page).toContain("Send code");
  });

  it("signs in a new person with an emailed code, asks their name, then returns them", async () => {
    const browser = new Browser();
    const email = newEmail();
    const sent = await browser.post("/signin", { email: email.toUpperCase(), next: "/somewhere" });
    expect(sent.status).toBe(200);
    const page = await sent.text();
    expect(page).toContain(`A 6-digit code is on its way to ${email}.`);
    expect(page).toContain('autocomplete="one-time-code"');

    const res = await browser.post("/signin/code", { email, code: codeSentTo(logSpy, email), next: "/somewhere" });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/signin/name?next=%2Fsomewhere");
    expect(res.headers.get("set-cookie")).toMatch(/sid=[0-9A-F]{64}; Max-Age=7776000; Path=\/; HttpOnly; SameSite=Lax/);

    expect(await (await browser.get("/signin/name?next=%2Fsomewhere")).text()).toContain("What is your name?");
    const named = await browser.post("/signin/name", { name: "  Sam Rivera ", next: "/somewhere" });
    expect(named.headers.get("location")).toBe("/somewhere");
    const row = await env.DB.prepare("SELECT name FROM people WHERE email = ?").bind(email).first<{ name: string }>();
    expect(row?.name).toBe("Sam Rivera");
  });

  it("sends a person who already has a name straight back", async () => {
    const person = await addPerson();
    const browser = new Browser();
    await browser.post("/signin", { email: person.email, next: "/setup/FF0000000000AA" });
    const res = await browser.post("/signin/code", {
      email: person.email,
      code: codeSentTo(logSpy, person.email),
      next: "/setup/FF0000000000AA",
    });
    expect(res.headers.get("location")).toBe("/setup/FF0000000000AA");
  });

  it("says the same thing whether or not the address has an account", async () => {
    const known = await addPerson();
    const unknown = newEmail();
    const a = await (await new Browser().post("/signin", { email: known.email, next: "/" })).text();
    const b = await (await new Browser().post("/signin", { email: unknown, next: "/" })).text();
    expect(a.replaceAll(known.email, "X")).toBe(b.replaceAll(unknown, "X"));
  });

  it("explains a wrong code and lets the person try again", async () => {
    const browser = new Browser();
    const email = newEmail();
    await browser.post("/signin", { email, next: "/" });
    const right = codeSentTo(logSpy, email);
    const wrong = String((Number(right) + 1) % 1_000_000).padStart(6, "0");

    const res = await browser.post("/signin/code", { email, code: wrong, next: "/" });
    expect(res.status).toBe(400);
    expect(await res.text()).toContain("That code is not right.");
    expect((await browser.post("/signin/code", { email, code: right, next: "/" })).status).toBe(303);
  });

  it("asks for a new code after too many wrong tries", async () => {
    const browser = new Browser();
    const email = newEmail();
    await browser.post("/signin", { email, next: "/" });
    let res: Response | undefined;
    for (let i = 0; i < 5; i++) res = await browser.post("/signin/code", { email, code: "abcdef", next: "/" });
    expect(await res!.text()).toContain("Ask for a new one.");
  });

  it("never sends anyone to another site after sign-in", async () => {
    for (const next of ["//evil.example", "https://evil.example", "/\\evil.example", "evil", "/\t/evil.example", "/\n/evil.example"]) {
      const browser = new Browser();
      const email = newEmail();
      await browser.post("/signin", { email, next });
      await browser.post("/signin/code", { email, code: codeSentTo(logSpy, email), next });
      const res = await browser.post("/signin/name", { name: "Pat", next });
      expect(res.headers.get("location")).toBe("/");
    }
  });

  it("refuses a fourth code within 15 minutes", async () => {
    const email = newEmail();
    for (let i = 0; i < 3; i++) expect((await new Browser().post("/signin", { email, next: "/" })).status).toBe(200);
    const res = await new Browser().post("/signin", { email, next: "/" });
    expect(res.status).toBe(429);
    expect(await res.text()).toContain("Three codes were sent to this address");
  });

  it("turns away a connection that asks for far more than 5 codes a minute", async () => {
    const browser = new Browser();
    const statuses: number[] = [];
    for (let i = 0; i < 20; i++) statuses.push((await browser.post("/signin", { email: newEmail(), next: "/" })).status);
    expect(statuses[0]).toBe(200);
    // Even if the run crosses a one-minute window, at most 10 of 20 can pass.
    expect(statuses.filter((status) => status === 429).length).toBeGreaterThanOrEqual(10);
  });

  it("says so when the email cannot be sent, and never shows the code", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 500 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const browser = new Browser({ ...env, ENV: "demo", RESEND_API_KEY: "re_test" }, "https://localhost");
    const email = newEmail();
    const res = await browser.post("/signin", { email, next: "/" });
    expect(res.status).toBe(502);
    const page = await res.text();
    expect(page).toContain("could not be sent");
    expect(page).not.toMatch(/\b\d{6}\b/);
    const row = await env.DB.prepare("SELECT count(*) AS n FROM login_codes WHERE email = ?").bind(email).first<{ n: number }>();
    expect(row?.n).toBe(0);
  });

  it("shows who is signed in, and signs out", async () => {
    const person = await addPerson();
    const browser = await signedInAs(person.id);
    expect(await (await browser.get("/signin")).text()).toContain(`Signed in as ${person.email}.`);
    const out = await browser.post("/signout", {});
    expect(out.headers.get("location")).toBe("/");
    expect(browser.cookies.has("sid")).toBe(false);
    expect(await (await browser.get("/signin")).text()).toContain("Send code");
  });

  it("asks a signed-out visitor to sign in before naming themselves", async () => {
    const res = await new Browser().get("/signin/name?next=%2Fx");
    expect(res.headers.get("location")).toBe("/signin?next=%2Fx");
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- test/signin.test.ts`
Expected: FAIL, because the sign-in pages do not exist yet and every request gets the "Page not found" page.

- [ ] **Step 3: Write the pages and add them to the app**

```tsx file=src/signin/routes.tsx
// Sign-in pages (spec section 8.1). A code is emailed and typed into the same page. Emailed links
// are not used, because on iPhone they open in a different browser from the one that asked.

import { Hono } from "hono";
import type { AppEnv } from "../env";
import { sendEmail } from "../email";
import { Layout } from "../pages/layout";
import { checkLoginCode, createLoginCode, deleteLoginCode, normalizeEmail } from "./codes";
import { endSession, findOrCreatePerson, signedIn, startSession } from "./session";

export const signinRoutes = new Hono<AppEnv>();

/** A path on this site, or "/". Stops a crafted link from sending someone elsewhere after sign-in. */
export function safeNext(raw: unknown): string {
  return typeof raw === "string" && raw.length <= 300 && /^\/(?![/\\])[^\x00-\x20\x7f]*$/.test(raw) ? raw : "/";
}

export const signInLink = (next: string) => `/signin?next=${encodeURIComponent(next)}`;

function EmailForm(props: { next: string; email?: string; message?: string }) {
  return (
    <Layout title="Sign in">
      <h1>Sign in</h1>
      {props.message ? <p class="warn">{props.message}</p> : null}
      <p>Enter your email address. We will send you a 6-digit code.</p>
      <form method="post" action="/signin">
        <input type="hidden" name="next" value={props.next} />
        <p>
          <label>
            Email address
            <input type="email" name="email" value={props.email ?? ""} autocomplete="email" required />
          </label>
        </p>
        <button type="submit">Send code</button>
      </form>
    </Layout>
  );
}

function CodeForm(props: { next: string; email: string; message?: string }) {
  return (
    <Layout title="Enter your code">
      <h1>Enter your code</h1>
      {props.message ? <p class="warn">{props.message}</p> : null}
      <p>A 6-digit code is on its way to {props.email}. It works for 10 minutes.</p>
      <form method="post" action="/signin/code">
        <input type="hidden" name="next" value={props.next} />
        <input type="hidden" name="email" value={props.email} />
        <p>
          <label>
            Code
            <input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength={7} required />
          </label>
        </p>
        <button type="submit">Sign in</button>
      </form>
      <form method="post" action="/signin">
        <input type="hidden" name="next" value={props.next} />
        <input type="hidden" name="email" value={props.email} />
        <p>
          No code after a minute? <button type="submit">Send a new code</button>
        </p>
      </form>
      <p>
        <a href={signInLink(props.next)}>Use a different email address</a>
      </p>
    </Layout>
  );
}

function NameForm(props: { next: string; message?: string }) {
  return (
    <Layout title="Your name">
      <h1>What is your name?</h1>
      {props.message ? <p class="warn">{props.message}</p> : null}
      <form method="post" action="/signin/name">
        <input type="hidden" name="next" value={props.next} />
        <p>
          <label>
            Your name
            <input name="name" autocomplete="name" maxlength={80} required />
          </label>
        </p>
        <button type="submit">Continue</button>
      </form>
    </Layout>
  );
}

const text = (value: unknown) => (typeof value === "string" ? value : "");

signinRoutes.get("/signin", async (c) => {
  const next = safeNext(c.req.query("next"));
  const me = await signedIn(c);
  if (!me) return c.html(<EmailForm next={next} />);
  return c.html(
    <Layout title="Signed in">
      <h1>You are signed in</h1>
      <p>Signed in as {me.email}.</p>
      <p>
        <a class="button" href={next}>
          Continue
        </a>
      </p>
      <form method="post" action="/signout">
        <button type="submit">Sign out</button>
      </form>
    </Layout>,
  );
});

signinRoutes.post("/signin", async (c) => {
  const body = await c.req.parseBody();
  const next = safeNext(body.next);
  const typed = text(body.email);

  // Spec section 11: at most 5 code requests a minute from one address.
  const address = c.req.header("cf-connecting-ip") ?? "unknown";
  if (!(await c.env.SIGNIN_LIMITER.limit({ key: address })).success) {
    return c.html(
      <EmailForm next={next} email={typed} message="Too many codes were asked for from this connection. Wait a minute, then try again." />,
      429,
    );
  }

  const email = normalizeEmail(typed);
  if (!email) {
    return c.html(<EmailForm next={next} email={typed} message="Enter a full email address, like name@example.com." />, 400);
  }

  const made = await createLoginCode(c.env.DB, email);
  if (!made) {
    return c.html(
      <EmailForm
        next={next}
        email={email}
        message="Three codes were sent to this address in the last 15 minutes. Use the newest one, or wait and ask again."
      />,
      429,
    );
  }

  const sent = await sendEmail(c.env, {
    to: email,
    subject: `${made.code} is your sign-in code`,
    text: `Your sign-in code is ${made.code}.\n\nIt works for 10 minutes. If you did not ask for it, you can ignore this email.`,
  });
  if (!sent) {
    // The code is never shown on screen instead (spec section 12).
    await deleteLoginCode(c.env.DB, made.id);
    return c.html(
      <EmailForm next={next} email={email} message="The email with your code could not be sent. Try again in a moment." />,
      502,
    );
  }
  return c.html(<CodeForm next={next} email={email} />);
});

signinRoutes.post("/signin/code", async (c) => {
  const body = await c.req.parseBody();
  const next = safeNext(body.next);
  const email = normalizeEmail(text(body.email));
  if (!email) return c.html(<EmailForm next={next} />, 400);

  const result = await checkLoginCode(c.env.DB, email, text(body.code));
  if (result === "wrong") {
    return c.html(<CodeForm next={next} email={email} message="That code is not right. Check the newest email and try again." />, 400);
  }
  if (result === "dead") {
    return c.html(
      <EmailForm next={next} email={email} message="That code has expired or was tried too many times. Ask for a new one." />,
      400,
    );
  }

  const person = await findOrCreatePerson(c.env.DB, email);
  await startSession(c, person.id);
  return c.redirect(person.name ? next : `/signin/name?next=${encodeURIComponent(next)}`, 303);
});

signinRoutes.get("/signin/name", async (c) => {
  const next = safeNext(c.req.query("next"));
  if (!(await signedIn(c))) return c.redirect(signInLink(next), 302);
  return c.html(<NameForm next={next} />);
});

signinRoutes.post("/signin/name", async (c) => {
  const body = await c.req.parseBody();
  const next = safeNext(body.next);
  const me = await signedIn(c);
  if (!me) return c.redirect(signInLink(next), 303);

  const name = text(body.name).trim();
  if (!name || name.length > 80) return c.html(<NameForm next={next} message="Enter your name, up to 80 letters." />, 400);
  await c.env.DB.prepare("UPDATE people SET name = ? WHERE id = ?").bind(name, me.personId).run();
  return c.redirect(next, 303);
});

signinRoutes.post("/signout", async (c) => {
  await endSession(c);
  return c.redirect("/", 303);
});
```

```tsx file=src/index.tsx
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnv } from "./env";
import { Layout } from "./pages/layout";
import { signinRoutes } from "./signin/routes";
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
app.route("/", signinRoutes);

app.notFound((c) =>
  c.html(
    <Layout title="Page not found">
      <h1>Page not found</h1>
      <p>There is nothing at this address.</p>
      <p>
        <a href="/">Go to the home page</a>
      </p>
    </Layout>,
    404,
  ),
);

app.onError((error, c) => {
  // A refused cross-site form gets a page in plain words instead of the bare text "Forbidden".
  if (error instanceof HTTPException && error.status === 403) {
    return c.html(
      <Layout title="Not accepted">
        <h1>That was not accepted</h1>
        <p>It did not come from this site. Go back, reload the page and try again.</p>
        <p>
          <a href="/">Go to the home page</a>
        </p>
      </Layout>,
      403,
    );
  }
  // Other deliberate refusals keep their own response. Server errors never pass through.
  if (error instanceof HTTPException && error.status < 500) return error.getResponse();
  console.error(
    JSON.stringify({ event: "unhandled_error", path: new URL(c.req.url).pathname, message: String(error) }),
  );
  return c.html(
    <Layout title="Something went wrong">
      <h1>Something went wrong</h1>
      <p>Sorry, this page did not load. Please try again in a moment.</p>
      <p>
        <a href="/">Go to the home page</a>
      </p>
    </Layout>,
    500,
  );
});

export default app;
```

- [ ] **Step 4: Run every test and the type check**

Run: `npm test`
Expected: PASS, 141 tests, including 12 in `test/signin.test.ts`.

Run: `npm run typecheck`
Expected: exits 0.

- [ ] **Step 5: Commit**

```bash
git add src/signin/routes.tsx src/index.tsx test/browser.ts test/signin.test.ts
git commit -m "Add sign-in pages with emailed codes"
```

---

### Task 6: The demo provider script

**Files:**
- Create: `scripts/seed-sql.ts`, `scripts/seed-demo.mjs`, `test/seed-sql.test.ts`
- Modify: `package.json`

**Interfaces:**
- Produces: `DEMO_PROVIDER_ID`, `type DemoSeed`, and `demoSeedSql(seed, ids, now): string` from `scripts/seed-sql.ts`. The command `npm run seed -- <local|demo> "<provider name>" <tech email> <office email>`.
- Note: `scripts/seed-demo.mjs` runs in Node, not in Workers. Node 22 runs the TypeScript file it imports when given `--experimental-strip-types`, which the `seed` script in `package.json` passes. It is not part of the type check, so it is kept short.

- [ ] **Step 1: Write the failing test**

```ts file=test/seed-sql.test.ts
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { DEMO_PROVIDER_ID, demoSeedSql } from "../scripts/seed-sql";

const ids = { tech: "a1111111-1111-4111-8111-111111111111", office: "a2222222-2222-4222-8222-222222222222" };
const seed = { providerName: "Demo Heating & Air", techEmail: "Tech@Example.com", officeEmail: "tech+office@example.com" };

async function members() {
  const { results } = await env.DB.prepare(
    `SELECT pr.name AS provider, pr.contact_email, p.id, p.email, p.name, m.role
     FROM provider_members m JOIN people p ON p.id = m.person_id JOIN providers pr ON pr.id = m.provider_id
     ORDER BY m.role DESC`,
  ).all();
  return results;
}

describe("the demo seed (spec section 2.2)", () => {
  it("loads the provider, its tech and its office", async () => {
    await env.DB.exec(demoSeedSql(seed, ids, 1000));
    expect(await members()).toEqual([
      { provider: "Demo Heating & Air", contact_email: "tech+office@example.com", id: ids.tech, email: "tech@example.com", name: "Demo tech", role: "tech" },
      { provider: "Demo Heating & Air", contact_email: "tech+office@example.com", id: ids.office, email: "tech+office@example.com", name: "Demo office", role: "owner" },
    ]);
  });

  it("can be run again to rename the provider, without making anything twice", async () => {
    await env.DB.exec(demoSeedSql(seed, ids, 1000));
    await env.DB.exec(
      demoSeedSql({ ...seed, providerName: "Bob's Heating" }, { tech: "b1", office: "b2" }, 2000),
    );
    const rows = await members();
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r.provider)).toEqual(["Bob's Heating", "Bob's Heating"]);
    expect(rows.map((r) => r.id)).toEqual([ids.tech, ids.office]);
    const count = await env.DB.prepare("SELECT count(*) AS n FROM providers WHERE id = ?").bind(DEMO_PROVIDER_ID).first<{ n: number }>();
    expect(count?.n).toBe(1);
  });

  it("refuses a missing name, a bad address, or one address for both people", () => {
    expect(() => demoSeedSql({ ...seed, providerName: " " }, ids, 1)).toThrow(/name/);
    expect(() => demoSeedSql({ ...seed, techEmail: "nobody" }, ids, 1)).toThrow(/email/);
    expect(() => demoSeedSql({ ...seed, officeEmail: "tech@example.com" }, ids, 1)).toThrow(/different/);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- test/seed-sql.test.ts`
Expected: FAIL, because `../scripts/seed-sql` does not exist.

- [ ] **Step 3: Write the SQL builder and the command**

```ts file=scripts/seed-sql.ts
// The SQL that loads the demo provider and its two people (spec section 2.2). Kept apart from the
// command that runs it so a test can check it against a real database. Running it again with new
// values renames the provider or changes the addresses without creating anything twice.

export type DemoSeed = { providerName: string; techEmail: string; officeEmail: string };

/** Fixed, so every run updates the same provider. */
export const DEMO_PROVIDER_ID = "00000000-0000-4000-8000-0000000d0001";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const quote = (value: string) => `'${value.replaceAll("'", "''")}'`;

/** One statement per line, which is the form both `wrangler d1 execute --file` and D1's exec() accept. */
export function demoSeedSql(seed: DemoSeed, ids: { tech: string; office: string }, now: number): string {
  const name = seed.providerName.trim();
  const tech = seed.techEmail.trim().toLowerCase();
  const office = seed.officeEmail.trim().toLowerCase();
  if (!name || name.length > 80) throw new Error("The provider name must be 1 to 80 characters.");
  for (const email of [tech, office]) if (!EMAIL.test(email)) throw new Error(`Not an email address: ${email}`);
  if (tech === office) throw new Error("The tech and the office need different addresses.");

  const p = quote(DEMO_PROVIDER_ID);
  return [
    `INSERT INTO providers (id, name, contact_email, created_at) VALUES (${p}, ${quote(name)}, ${quote(office)}, ${now}) ON CONFLICT (id) DO UPDATE SET name = excluded.name, contact_email = excluded.contact_email;`,
    `INSERT INTO people (id, email, name, created_at) VALUES (${quote(ids.tech)}, ${quote(tech)}, 'Demo tech', ${now}) ON CONFLICT (email) DO NOTHING;`,
    `INSERT INTO people (id, email, name, created_at) VALUES (${quote(ids.office)}, ${quote(office)}, 'Demo office', ${now}) ON CONFLICT (email) DO NOTHING;`,
    // Membership is replaced rather than updated, so a changed address or role always wins.
    `DELETE FROM provider_members WHERE provider_id = ${p} OR person_id IN (SELECT id FROM people WHERE email IN (${quote(tech)}, ${quote(office)}));`,
    `INSERT INTO provider_members (provider_id, person_id, role, created_at) SELECT ${p}, id, 'tech', ${now} FROM people WHERE email = ${quote(tech)};`,
    `INSERT INTO provider_members (provider_id, person_id, role, created_at) SELECT ${p}, id, 'owner', ${now} FROM people WHERE email = ${quote(office)};`,
  ].join("\n");
}
```

```js file=scripts/seed-demo.mjs
// Loads the demo provider, its tech and its office into a database.
//
//   npm run seed -- local "Demo Heating & Air" you@example.com you+office@example.com
//   npm run seed -- demo  "Demo Heating & Air" you@example.com you+office@example.com
//
// The addresses are typed here and never stored in the repository.

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { demoSeedSql } from "./seed-sql.ts";

const [target, providerName, techEmail, officeEmail] = process.argv.slice(2);
if (!["local", "demo"].includes(target) || !providerName || !techEmail || !officeEmail) {
  console.error('Usage: npm run seed -- <local|demo> "<provider name>" <tech email> <office email>');
  process.exit(1);
}

const sql = demoSeedSql(
  { providerName, techEmail, officeEmail },
  { tech: crypto.randomUUID(), office: crypto.randomUUID() },
  Date.now(),
);

const folder = mkdtempSync(path.join(tmpdir(), "seed-"));
const file = path.join(folder, "seed.sql");
writeFileSync(file, sql);
try {
  const where = target === "local" ? ["--local"] : ["--env", "demo", "--remote"];
  execFileSync("npx", ["wrangler", "d1", "execute", "DB", ...where, "--file", file], { stdio: "inherit" });
  console.log(`Loaded "${providerName}" with its tech and office into the ${target} database.`);
} finally {
  rmSync(folder, { recursive: true });
}
```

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
    "deploy:demo": "wrangler deploy --env demo",
    "seed": "node --experimental-strip-types --no-warnings scripts/seed-demo.mjs"
  },
  "dependencies": {
    "hono": "^4.13.23",
    "uqr": "^0.1.3"
  },
  "devDependencies": {
    "@cloudflare/vitest-plugin": "^1.9.2",
    "typescript": "^7.0.2",
    "vitest": "^5.1.2",
    "wrangler": "^4.168.0"
  }
}
```

- [ ] **Step 4: Run every test and the type check**

Run: `npm test`
Expected: PASS, 144 tests, including 3 in `test/seed-sql.test.ts`.

Run: `npm run typecheck`
Expected: exits 0.

- [ ] **Step 5: Load a demo provider into this computer's database**

These are made-up addresses for local use only.

```bash
npm run seed -- local "Demo Heating & Air" tech@example.com tech+office@example.com
```

Expected: Wrangler reports the statements ran, then `Loaded "Demo Heating & Air" with its tech and office into the local database.`

- [ ] **Step 6: Commit**

```bash
git add scripts/seed-sql.ts scripts/seed-demo.mjs test/seed-sql.test.ts package.json
git commit -m "Add the script that loads the demo provider, tech and office"
```

---

### Task 7: The access rules

**Files:**
- Create: `src/access.ts`, `test/access.test.ts`

**Interfaces:**
- Consumes: `TapPass` from `src/tags/pass.ts`.
- Produces: `type Viewer`, `type ThingFacts = { owner_person_id; grant_provider_ids: string[]; tag_uid }`, `type Target = { blankTag: string } | { thing: ThingFacts }`, `type Access = { view; providerId; canLog; verifiedOnSite; canRequestService }`, `accessFor(viewer, target, pass): Access`, `type PhotoUse`, and `canSeePhoto(viewer, photo): boolean`. `view` is one of `minimal`, `not_set_up`, `setup_needs_tap`, `setup`, `provider` and `owner`. A `SignedIn` from Task 4 can be passed as a `Viewer` directly.
- Note: this is a pure function with no database. The first eight tests are the eight rows of spec section 7, in order.

- [ ] **Step 1: Write the failing test**

```ts file=test/access.test.ts
import { describe, expect, it } from "vitest";
import { accessFor, canSeePhoto, type Access, type ThingFacts } from "../src/access";
import type { TapPass } from "../src/tags/pass";

// Plain data only. Each test in the first block is one row of the table in spec section 7.
const TAG = "FF0000000000A1";
const pass = (tag_uid: string): TapPass => ({ tag_uid, counter: 5, created_at: 1, expires_at: 2 });
const tech = { personId: "tech-1", providerId: "provider-a" };
const otherTech = { personId: "tech-2", providerId: "provider-b" };
const homeowner = { personId: "owner-1", providerId: null };
const someone = { personId: "someone-1", providerId: null };
const thing: ThingFacts = { owner_person_id: "owner-1", grant_provider_ids: ["provider-a"], tag_uid: TAG };

const none = { providerId: null, canLog: false, verifiedOnSite: false, canRequestService: false };
const minimal: Access = { view: "minimal", ...none };

describe("accessFor: one test per row of spec section 7", () => {
  it("row 1: not signed in, active tag, by tap or QR: minimal card", () => {
    expect(accessFor(null, { thing }, pass(TAG))).toEqual(minimal);
    expect(accessFor(null, { thing }, null)).toEqual(minimal);
  });

  it("row 2: not signed in, or signed in but not a provider's tech, blank tag: not set up yet", () => {
    expect(accessFor(null, { blankTag: TAG }, pass(TAG))).toEqual({ view: "not_set_up", ...none });
    expect(accessFor(someone, { blankTag: TAG }, pass(TAG))).toEqual({ view: "not_set_up", ...none });
  });

  it("row 3: signed-in tech, blank tag, valid tap pass for that tag: setup screen", () => {
    expect(accessFor(tech, { blankTag: TAG }, pass(TAG))).toEqual({ view: "setup", ...none, providerId: "provider-a" });
  });

  it("row 4: signed-in tech, blank tag, no valid pass: setup needs a tap", () => {
    expect(accessFor(tech, { blankTag: TAG }, null)).toEqual({ view: "setup_needs_tap", ...none });
    expect(accessFor(tech, { blankTag: TAG }, pass("FF0000000000B2"))).toEqual({ view: "setup_needs_tap", ...none });
  });

  it("row 5: tech whose provider has a grant, valid tap pass: record, log verified on site", () => {
    expect(accessFor(tech, { thing }, pass(TAG))).toEqual({
      view: "provider",
      ...none,
      providerId: "provider-a",
      canLog: true,
      verifiedOnSite: true,
    });
  });

  it("row 6: same tech, no valid pass (QR or stale link): record, log not verified", () => {
    const expected = { view: "provider", ...none, providerId: "provider-a", canLog: true, verifiedOnSite: false };
    expect(accessFor(tech, { thing }, null)).toEqual(expected);
    expect(accessFor(tech, { thing }, pass("FF0000000000B2"))).toEqual(expected);
  });

  it("row 7: tech from another provider, or any other signed-in person: minimal card", () => {
    expect(accessFor(otherTech, { thing }, pass(TAG))).toEqual(minimal);
    expect(accessFor(someone, { thing }, pass(TAG))).toEqual(minimal);
  });

  it("row 8: the person who owns the place: everything, can request service", () => {
    expect(accessFor(homeowner, { thing }, null)).toEqual({ view: "owner", ...none, canRequestService: true });
  });
});

describe("accessFor: rules behind the table", () => {
  it("checks ownership before provider membership", () => {
    const ownerWhoIsATech = { personId: "owner-1", providerId: "provider-a" };
    expect(accessFor(ownerWhoIsATech, { thing }, pass(TAG)).view).toBe("owner");
  });

  it("gives an unclaimed home's provider the record, and nobody the owner view", () => {
    const unclaimed = { ...thing, owner_person_id: null };
    expect(accessFor(tech, { thing: unclaimed }, null).view).toBe("provider");
    expect(accessFor(someone, { thing: unclaimed }, null)).toEqual(minimal);
  });

  it("gives nothing to a provider whose grant was revoked", () => {
    expect(accessFor(tech, { thing: { ...thing, grant_provider_ids: [] } }, pass(TAG))).toEqual(minimal);
  });
});

describe("canSeePhoto (spec section 7)", () => {
  const provider = accessFor(tech, { thing }, null);
  const owner = accessFor(homeowner, { thing }, null);
  const stranger = accessFor(null, { thing }, null);

  it("shows a unit photo to anyone with the system's link", () => {
    expect(canSeePhoto(null, { use: "unit", access: stranger })).toBe(true);
  });

  it("shows a label photo only to the owner and a provider with a grant", () => {
    expect(canSeePhoto(null, { use: "label", access: stranger })).toBe(false);
    expect(canSeePhoto(otherTech, { use: "label", access: accessFor(otherTech, { thing }, null) })).toBe(false);
    expect(canSeePhoto(tech, { use: "label", access: provider })).toBe(true);
    expect(canSeePhoto(homeowner, { use: "label", access: owner })).toBe(true);
  });

  it("shows a log photo only to the owner and the provider that wrote the entry", () => {
    expect(canSeePhoto(tech, { use: "log", access: provider, logProviderId: "provider-a" })).toBe(true);
    expect(canSeePhoto(tech, { use: "log", access: provider, logProviderId: "provider-b" })).toBe(false);
    expect(canSeePhoto(homeowner, { use: "log", access: owner, logProviderId: "provider-b" })).toBe(true);
    expect(canSeePhoto(null, { use: "log", access: stranger, logProviderId: "provider-a" })).toBe(false);
  });

  it("shows a photo not yet attached to anything only to the person who uploaded it", () => {
    expect(canSeePhoto(tech, { use: "none", uploadedBy: "tech-1" })).toBe(true);
    expect(canSeePhoto(otherTech, { use: "none", uploadedBy: "tech-1" })).toBe(false);
    expect(canSeePhoto(null, { use: "none", uploadedBy: "tech-1" })).toBe(false);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- test/access.test.ts`
Expected: FAIL, because `../src/access` does not exist.

- [ ] **Step 3: Write the implementation**

```ts file=src/access.ts
// The access rules (spec section 7). Every page and every action asks accessFor what the person
// may see and do. Nothing else in the code decides access.

import type { TapPass } from "./tags/pass";

/** The signed-in person, or null. providerId is the provider they work for, as owner or tech. */
export type Viewer = { personId: string; providerId: string | null } | null;

/** What the rules need to know about a system. ThingRecord from src/records/things.ts has these fields. */
export type ThingFacts = {
  /** The person who owns the home, or null until it is claimed. */
  owner_person_id: string | null;
  /** Providers with an active service grant on this system. */
  grant_provider_ids: string[];
  /** The active tag on this system, if any. */
  tag_uid: string | null;
};

export type Target = { blankTag: string } | { thing: ThingFacts };

export type Access = {
  /**
   * minimal:          the stranger card: unit photo and "Maintained with [app] by [provider]"
   * not_set_up:       "This tag is not set up yet."
   * setup_needs_tap:  a tech at a blank tag without a valid tap pass
   * setup:            the setup screen
   * provider:         the system's record and this provider's own entries
   * owner:            everything, with real provider names
   */
  view: "minimal" | "not_set_up" | "setup_needs_tap" | "setup" | "provider" | "owner";
  /** The provider this person acts for when setting up or logging. */
  providerId: string | null;
  canLog: boolean;
  /** A visit logged now is marked verified on site. */
  verifiedOnSite: boolean;
  canRequestService: boolean;
};

const NOTHING = { providerId: null, canLog: false, verifiedOnSite: false, canRequestService: false };

/**
 * pass is the unexpired tap pass this request carries for the tag in question, as readTapPass
 * returns it, or null. A pass for any other tag counts as no pass.
 */
export function accessFor(viewer: Viewer, target: Target, pass: TapPass | null): Access {
  if ("blankTag" in target) {
    if (!viewer?.providerId) return { view: "not_set_up", ...NOTHING };
    if (pass?.tag_uid !== target.blankTag) return { view: "setup_needs_tap", ...NOTHING };
    return { view: "setup", ...NOTHING, providerId: viewer.providerId };
  }

  const { thing } = target;
  // Ownership is checked first, then provider membership.
  if (viewer && thing.owner_person_id === viewer.personId) {
    return { view: "owner", ...NOTHING, canRequestService: true };
  }
  if (viewer?.providerId && thing.grant_provider_ids.includes(viewer.providerId)) {
    const verified = pass !== null && thing.tag_uid !== null && pass.tag_uid === thing.tag_uid;
    return { view: "provider", ...NOTHING, providerId: viewer.providerId, canLog: true, verifiedOnSite: verified };
  }
  // Anyone else, including a tech from another provider, sees what a stranger sees.
  return { view: "minimal", ...NOTHING };
}

/** How a photo is used, as findPhotoUse in src/records/photos.ts reports it. */
export type PhotoUse =
  | { use: "none"; uploadedBy: string }
  | { use: "unit" | "label"; access: Access }
  | { use: "log"; access: Access; logProviderId: string | null };

/**
 * The unit photo is visible to anyone who has the system's link, so anyone can check a sticker is
 * on the equipment it claims. Label photos need the owner or a provider with a grant. A photo on a
 * log entry needs the owner or the provider that wrote the entry. A photo not yet attached to
 * anything is visible only to the person who uploaded it.
 */
export function canSeePhoto(viewer: Viewer, photo: PhotoUse): boolean {
  switch (photo.use) {
    case "none":
      return viewer?.personId === photo.uploadedBy;
    case "unit":
      return true;
    case "label":
      return photo.access.view === "owner" || photo.access.view === "provider";
    case "log":
      return (
        photo.access.view === "owner" ||
        (photo.access.view === "provider" && photo.access.providerId === photo.logProviderId)
      );
  }
}
```

- [ ] **Step 4: Run every test and the type check**

Run: `npm test`
Expected: PASS, 159 tests, including 15 in `test/access.test.ts`.

Run: `npm run typecheck`
Expected: exits 0.

- [ ] **Step 5: Commit**

```bash
git add src/access.ts test/access.test.ts
git commit -m "Add the access rules with one test per row of the spec's table"
```

---

### Task 8: Reading records

Change recorded during execution (2026-11-26): the task review found that a provider view without its provider would see every provider's entries, because no provider means "everything" for the owner. `logsFor` now returns nothing in that case, and a test covers it.

**Files:**
- Create: `src/records/things.ts`, `test/things.test.ts`

**Interfaces:**
- Consumes: `Access` from Task 7.
- Produces: `type KindField = { key; label }`, `type Kind = { id; slug; name; fields }`, `type ThingRecord` (every field of `ThingFacts`, so it can be passed to `accessFor` as is, plus what the system page shows), `type VisitCard = { summary; work_done: string[]; parts: string[]; follow_up }`, `type LogEntry`, `type RecentPlace = { id; label; created_at; systems }`, and the functions `listKinds(db)`, `getThing(db, id)`, `logsFor(db, thingId, access)` and `recentPlaces(db, personId)`.

- [ ] **Step 1: Write the failing test**

```ts file=test/things.test.ts
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { accessFor } from "../src/access";
import { getThing, listKinds, logsFor, recentPlaces } from "../src/records/things";
import { addPerson, addProvider, addProviderWithThing, addThing } from "./seed";

describe("listKinds", () => {
  it("lists the six kinds with their fields", async () => {
    const kinds = await listKinds(env.DB);
    expect(kinds.map((k) => k.name)).toEqual(["Furnace", "Air conditioner", "Heat pump", "Water heater", "Boiler", "Other"]);
    expect(kinds[0].fields[2]).toEqual({ key: "serial", label: "Serial number" });
  });
});

describe("getThing", () => {
  it("returns a system with its kind, home, provider, tag and grants", async () => {
    const seeded = await addProviderWithThing();
    const thing = await getThing(env.DB, seeded.thingId);
    expect(thing).toMatchObject({
      id: seeded.thingId,
      name: "Furnace",
      kind_name: "Furnace",
      details: { manufacturer: "Carrier", model: "59SC5", serial: "SN-12345", year_made: "2019" },
      place_id: seeded.placeId,
      place_label: "12 Oak Street",
      owner_person_id: null,
      service_provider_name: "Test Heating",
      tag_uid: seeded.tagUid,
      grant_provider_ids: [seeded.providerId],
      unit_photo_id: seeded.unitPhotoId,
      label_photo_id: null,
    });
    expect(thing!.fields).toHaveLength(4);
  });

  it("leaves out a revoked grant and a retired tag", async () => {
    const seeded = await addProviderWithThing();
    await env.DB.prepare("UPDATE grants SET revoked_at = 1 WHERE thing_id = ?").bind(seeded.thingId).run();
    await env.DB.prepare("UPDATE tags SET status = 'retired' WHERE uid = ?").bind(seeded.tagUid).run();
    const thing = await getThing(env.DB, seeded.thingId);
    expect(thing?.grant_provider_ids).toEqual([]);
    expect(thing?.tag_uid).toBeNull();
  });

  it("returns null for a system that does not exist", async () => {
    expect(await getThing(env.DB, "no-such-thing")).toBeNull();
  });
});

describe("logsFor (spec section 7)", () => {
  async function thingWithTwoProviders() {
    const seeded = await addProviderWithThing();
    const owner = await addPerson();
    await env.DB.prepare("UPDATE places SET owner_person_id = ? WHERE id = ?").bind(owner.id, seeded.placeId).run();
    const otherProvider = await addProvider("Other Heating");
    const otherTech = await addPerson({ id: otherProvider, role: "tech" });
    await env.DB.prepare(
      `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, raw_note, card, verified_on_site, created_at)
       VALUES (?, ?, 'visit', ?, ?, 'their note', '{"summary":"their visit"}', 0, ?)`,
    )
      .bind(crypto.randomUUID(), seeded.thingId, otherTech.id, otherProvider, Date.now() + 1000)
      .run();
    return { ...seeded, ownerId: owner.id, thing: (await getThing(env.DB, seeded.thingId))! };
  }

  it("shows a provider only its own entries", async () => {
    const { thing, techId, providerId } = await thingWithTwoProviders();
    const logs = await logsFor(env.DB, thing.id, accessFor({ personId: techId, providerId }, { thing }, null));
    expect(logs.map((l) => l.type)).toEqual(["setup"]);
    expect(logs[0]).toMatchObject({ verified_on_site: true, provider_name: "Test Heating", photo_ids: [] });
  });

  it("shows the owner every entry, newest first, with real provider names", async () => {
    const { thing, ownerId } = await thingWithTwoProviders();
    const logs = await logsFor(env.DB, thing.id, accessFor({ personId: ownerId, providerId: null }, { thing }, null));
    expect(logs.map((l) => [l.provider_name, l.card.summary ?? null])).toEqual([
      ["Other Heating", "their visit"],
      ["Test Heating", null],
    ]);
  });

  it("shows a stranger nothing", async () => {
    const { thing } = await thingWithTwoProviders();
    expect(await logsFor(env.DB, thing.id, accessFor(null, { thing }, null))).toEqual([]);
  });

  it("shows nothing to a provider view that does not name its provider", async () => {
    const { thing, techId, providerId } = await thingWithTwoProviders();
    const access = accessFor({ personId: techId, providerId }, { thing }, null);
    expect(await logsFor(env.DB, thing.id, { ...access, providerId: null })).toEqual([]);
  });
});

describe("recentPlaces (spec section 8.2, step 5)", () => {
  it("lists the five homes this tech most recently set up a system in, with their systems", async () => {
    const providerId = await addProvider();
    const tech = await addPerson({ id: providerId, role: "tech" });
    const placeIds: string[] = [];
    for (let i = 0; i < 6; i++) placeIds.push((await addThing({ providerId, techId: tech.id })).placeId);

    const places = await recentPlaces(env.DB, tech.id);
    expect(places).toHaveLength(5);
    expect(places[0]).toMatchObject({ id: placeIds[5], label: "12 Oak Street", systems: "Furnace" });
    expect(places.map((p) => p.id)).not.toContain(placeIds[0]);
  });

  it("does not list another tech's homes", async () => {
    const providerId = await addProvider();
    const tech = await addPerson({ id: providerId, role: "tech" });
    const other = await addPerson({ id: providerId, role: "tech" });
    await addThing({ providerId, techId: other.id });
    expect(await recentPlaces(env.DB, tech.id)).toEqual([]);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- test/things.test.ts`
Expected: FAIL, because `../src/records/things` does not exist.

- [ ] **Step 3: Write the implementation**

```ts file=src/records/things.ts
// Reading records: systems, their history, the kinds of system, and a tech's recent homes.

import type { Access } from "../access";

export type KindField = { key: string; label: string };
export type Kind = { id: string; slug: string; name: string; fields: KindField[] };

/** One system with everything its page and the access rules need. */
export type ThingRecord = {
  id: string;
  name: string;
  details: Record<string, string>;
  unit_photo_id: string;
  label_photo_id: string | null;
  created_at: number;
  kind_name: string;
  fields: KindField[];
  place_id: string;
  place_label: string | null;
  owner_person_id: string | null;
  service_provider_name: string | null;
  tag_uid: string | null;
  grant_provider_ids: string[];
};

export type VisitCard = { summary: string; work_done: string[]; parts: string[]; follow_up: string };

export type LogEntry = {
  id: string;
  type: "setup" | "visit" | "service_request" | "correction";
  raw_note: string | null;
  card: Partial<VisitCard>;
  photo_ids: string[];
  verified_on_site: boolean;
  created_at: number;
  provider_name: string | null;
};

/** The newest version of each kind, in the order they were added. */
export async function listKinds(db: D1Database): Promise<Kind[]> {
  const { results } = await db
    .prepare(
      `SELECT id, slug, name, definition FROM kinds k
       WHERE version = (SELECT max(version) FROM kinds WHERE slug = k.slug)
       ORDER BY rowid`,
    )
    .all<{ id: string; slug: string; name: string; definition: string }>();
  return results.map((k) => ({ id: k.id, slug: k.slug, name: k.name, fields: JSON.parse(k.definition).fields }));
}

export async function getThing(db: D1Database, id: string): Promise<ThingRecord | null> {
  const row = await db
    .prepare(
      `SELECT t.id, t.name, t.details, t.unit_photo_id, t.label_photo_id, t.created_at,
         k.name AS kind_name, k.definition,
         pl.id AS place_id, pl.label AS place_label, pl.owner_person_id,
         sp.name AS service_provider_name,
         (SELECT uid FROM tags WHERE thing_id = t.id AND status = 'active') AS tag_uid,
         (SELECT json_group_array(provider_id) FROM grants WHERE thing_id = t.id AND revoked_at IS NULL) AS grants
       FROM things t
       JOIN kinds k ON k.id = t.kind_id
       JOIN places pl ON pl.id = t.place_id
       LEFT JOIN providers sp ON sp.id = t.service_provider_id
       WHERE t.id = ?`,
    )
    .bind(id)
    .first<Omit<ThingRecord, "details" | "fields" | "grant_provider_ids"> & { details: string; definition: string; grants: string }>();
  if (!row) return null;
  const { definition, grants, details, ...rest } = row;
  return {
    ...rest,
    details: JSON.parse(details),
    fields: JSON.parse(definition).fields,
    grant_provider_ids: JSON.parse(grants),
  };
}

/**
 * The entries this access may see, newest first. The owner sees every entry. A provider sees its
 * own entries only, so a second provider never sees the first one's work (spec section 7).
 */
export async function logsFor(db: D1Database, thingId: string, access: Access): Promise<LogEntry[]> {
  if (access.view !== "owner" && access.view !== "provider") return [];
  // The owner sees every entry, so a provider view must name its provider or see nothing.
  if (access.view === "provider" && !access.providerId) return [];
  const { results } = await db
    .prepare(
      `SELECT l.id, l.type, l.raw_note, l.card, l.photo_ids, l.verified_on_site, l.created_at, pr.name AS provider_name
       FROM logs l LEFT JOIN providers pr ON pr.id = l.author_provider_id
       WHERE l.thing_id = ?1 AND (?2 IS NULL OR l.author_provider_id = ?2)
       ORDER BY l.created_at DESC, l.rowid DESC`,
    )
    .bind(thingId, access.view === "owner" ? null : access.providerId)
    .all<Omit<LogEntry, "card" | "photo_ids" | "verified_on_site"> & { card: string; photo_ids: string; verified_on_site: number }>();
  return results.map((l) => ({
    ...l,
    card: JSON.parse(l.card),
    photo_ids: JSON.parse(l.photo_ids),
    verified_on_site: l.verified_on_site === 1,
  }));
}

export type RecentPlace = { id: string; label: string | null; created_at: number; systems: string };

/** The five homes this person most recently set up a system in (spec section 8.2, step 5). */
export async function recentPlaces(db: D1Database, personId: string): Promise<RecentPlace[]> {
  const { results } = await db
    .prepare(
      `SELECT pl.id, pl.label, pl.created_at,
         (SELECT group_concat(k.name, ', ') FROM things t2 JOIN kinds k ON k.id = t2.kind_id WHERE t2.place_id = pl.id) AS systems
       FROM logs l
       JOIN things t ON t.id = l.thing_id
       JOIN places pl ON pl.id = t.place_id
       WHERE l.type = 'setup' AND l.author_person_id = ?
       GROUP BY pl.id
       ORDER BY max(l.created_at) DESC, max(l.rowid) DESC
       LIMIT 5`,
    )
    .bind(personId)
    .all<RecentPlace>();
  return results;
}
```

- [ ] **Step 4: Run every test and the type check**

Run: `npm test`
Expected: PASS, 169 tests, including 10 in `test/things.test.ts`.

Run: `npm run typecheck`
Expected: exits 0.

- [ ] **Step 5: Commit**

```bash
git add src/records/things.ts test/things.test.ts
git commit -m "Add reading of systems, history, kinds and recent homes"
```

---

### Task 9: Photos

Change recorded during execution (2026-11-26, final security review): only a provider's tech can upload photos, so a signed-in stranger cannot fill the photo store, and the phone script clears the previous photo as soon as a new one is chosen and falls back for older Safari. The code blocks in this task show the code as first planned.

**Files:**
- Create: `src/records/photos.ts`, `public/photo.js`, `test/photos.test.ts`
- Modify: `src/index.tsx`

**Interfaces:**
- Consumes: Task 7's `accessFor` and `canSeePhoto`, Task 8's `getThing`, Task 4's `signedIn`.
- Produces: `MAX_PHOTO_BYTES`, `isJpeg(bytes)`, `savePhoto(env, personId, bytes): Promise<string>`, `findPhotoUse(db, id)`, `isOwnUnusedPhoto(db, id, personId): Promise<boolean>`, and `photoRoutes` with `POST /photos` (body: the JPEG, reply: `{ "id": "..." }` with status 201) and `GET /photo/:id`.
- Produces, in `public/photo.js`: for every `input[data-photo="X"]`, the chosen picture is shrunk to at most 1600 pixels on its long side, uploaded, and its id written to the hidden field named `X`. Task 10 adds the markup that uses it.
- Note: the browser script cannot run in Workers tests. It was checked in a real browser during verification, and the founder checks it on the iPhone in Task 12.

- [ ] **Step 1: Write the failing test**

```ts file=test/photos.test.ts
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { Browser, signedInAs } from "./browser";
import { addPerson, addProvider, addProviderWithThing, addThing } from "./seed";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

function upload(browser: Browser, body: Uint8Array, origin = browser.base): Promise<Response> {
  return browser.send("/photos", { method: "POST", body, headers: { "content-type": "image/jpeg", origin } });
}

/** Puts a file in R2 for a photo row that a seed helper created. */
const storeFile = (id: string) => env.PHOTOS.put(id, JPEG);

describe("POST /photos (spec sections 9 and 11)", () => {
  it("stores a JPEG from a signed-in person and returns its id", async () => {
    const person = await addPerson();
    const res = await upload(await signedInAs(person.id), JPEG);
    expect(res.status).toBe(201);
    const { id } = await res.json<{ id: string }>();

    const row = await env.DB.prepare("SELECT uploaded_by_person_id, bytes FROM photos WHERE id = ?").bind(id).first();
    expect(row).toEqual({ uploaded_by_person_id: person.id, bytes: JPEG.length });
    expect(new Uint8Array(await (await env.PHOTOS.get(id))!.arrayBuffer())).toEqual(JPEG);
  });

  it("refuses someone who is not signed in", async () => {
    expect((await upload(new Browser(), JPEG)).status).toBe(401);
  });

  it("refuses an upload sent from another site", async () => {
    const person = await addPerson();
    expect((await upload(await signedInAs(person.id), JPEG, "https://evil.example")).status).toBe(403);
  });

  it("refuses a file that is not a JPEG", async () => {
    const person = await addPerson();
    const res = await upload(await signedInAs(person.id), new TextEncoder().encode("<svg></svg>"));
    expect(res.status).toBe(415);
    expect(await res.json()).toEqual({ error: "Only JPEG photos can be added." });
  });

  it("refuses a photo over 2 MB", async () => {
    const person = await addPerson();
    const big = new Uint8Array(2 * 1024 * 1024 + 1);
    big.set(JPEG);
    expect((await upload(await signedInAs(person.id), big)).status).toBe(413);
  });

  it("turns away a person who uploads far more than 20 photos a minute", async () => {
    const person = await addPerson();
    const browser = await signedInAs(person.id);
    const statuses: number[] = [];
    for (let i = 0; i < 50; i++) statuses.push((await upload(browser, JPEG)).status);
    expect(statuses[0]).toBe(201);
    // Even if the run crosses a one-minute window, at most 40 of 50 can pass.
    expect(statuses.filter((status) => status === 429).length).toBeGreaterThanOrEqual(10);
  });
});

describe("GET /photo/:id (spec section 7)", () => {
  async function seeded() {
    const providerId = await addProvider();
    const tech = await addPerson({ id: providerId, role: "tech" });
    const owner = await addPerson();
    const thing = await addThing({ providerId, techId: tech.id, ownerId: owner.id, labelPhoto: true });
    await storeFile(thing.unitPhotoId);
    await storeFile(thing.labelPhotoId!);
    const other = await addProviderWithThing();
    return { tech, owner, thing, otherTech: other.techId };
  }

  const status = async (browser: Browser, id: string) => (await browser.get(`/photo/${id}`)).status;

  it("shows the unit photo to anyone, as a JPEG", async () => {
    const { thing } = await seeded();
    const res = await new Browser().get(`/photo/${thing.unitPhotoId}`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/jpeg");
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("shows the label photo only to the provider with the grant and the owner", async () => {
    const { tech, owner, thing, otherTech } = await seeded();
    const label = thing.labelPhotoId!;
    expect(await status(new Browser(), label)).toBe(404);
    expect(await status(await signedInAs(otherTech), label)).toBe(404);
    expect(await status(await signedInAs(tech.id), label)).toBe(200);
    expect(await status(await signedInAs(owner.id), label)).toBe(200);
  });

  it("shows a log photo only to the provider that wrote the entry and the owner", async () => {
    const { tech, owner, thing, otherTech } = await seeded();
    const uploaded = await upload(await signedInAs(tech.id), JPEG);
    const { id } = await uploaded.json<{ id: string }>();
    const providerId = (await env.DB.prepare("SELECT provider_id FROM provider_members WHERE person_id = ?").bind(tech.id).first<{ provider_id: string }>())!.provider_id;
    await env.DB.prepare(
      `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, photo_ids, verified_on_site, created_at)
       VALUES (?, ?, 'visit', ?, ?, '{}', ?, 0, ?)`,
    )
      .bind(crypto.randomUUID(), thing.thingId, tech.id, providerId, JSON.stringify([id]), Date.now())
      .run();

    expect(await status(new Browser(), id)).toBe(404);
    expect(await status(await signedInAs(otherTech), id)).toBe(404);
    expect(await status(await signedInAs(tech.id), id)).toBe(200);
    expect(await status(await signedInAs(owner.id), id)).toBe(200);
  });

  it("shows a photo not yet attached only to the person who uploaded it", async () => {
    const person = await addPerson();
    const someone = await addPerson();
    const { id } = await (await upload(await signedInAs(person.id), JPEG)).json<{ id: string }>();
    expect(await status(await signedInAs(person.id), id)).toBe(200);
    expect(await status(await signedInAs(someone.id), id)).toBe(404);
    expect(await status(new Browser(), id)).toBe(404);
  });

  it("returns 404 for a photo that does not exist", async () => {
    expect(await status(new Browser(), "no-such-photo")).toBe(404);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- test/photos.test.ts`
Expected: FAIL, because `/photos` and `/photo/:id` do not exist yet.

- [ ] **Step 3: Write the photo routes and the phone script**

```ts file=src/records/photos.ts
// Photos (spec sections 9 and 11). The file is kept in R2 and a row in the photos table records
// who uploaded it. A photo is attached to a system or a log entry only when someone confirms.

import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { accessFor, canSeePhoto, type PhotoUse } from "../access";
import type { AppEnv, Bindings } from "../env";
import { signedIn } from "../signin/session";
import { getThing } from "./things";

export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

/** Every JPEG file starts with the bytes FF D8 FF. */
export function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

export async function savePhoto(env: Pick<Bindings, "DB" | "PHOTOS">, personId: string, bytes: Uint8Array): Promise<string> {
  const id = crypto.randomUUID();
  await env.PHOTOS.put(id, bytes, { httpMetadata: { contentType: "image/jpeg" } });
  await env.DB.prepare("INSERT INTO photos (id, uploaded_by_person_id, bytes, created_at) VALUES (?, ?, ?, ?)")
    .bind(id, personId, bytes.length, Date.now())
    .run();
  return id;
}

export type StoredUse = {
  uploadedBy: string;
  use: "none" | "unit" | "label" | "log";
  thingId: string | null;
  logProviderId: string | null;
};

/** Who uploaded a photo and what it is attached to, or null if there is no such photo. */
export async function findPhotoUse(db: D1Database, id: string): Promise<StoredUse | null> {
  // ponytail: scans things and logs for each photo. Fine at demo size. Add indexes, or a table
  // linking logs to photos, if a provider's history grows into the thousands.
  const row = await db
    .prepare(
      `SELECT p.uploaded_by_person_id AS uploaded_by,
         (SELECT id FROM things WHERE unit_photo_id = p.id) AS unit_of,
         (SELECT id FROM things WHERE label_photo_id = p.id) AS label_of,
         (SELECT l.thing_id FROM logs l, json_each(l.photo_ids) j WHERE j.value = p.id) AS log_of,
         (SELECT l.author_provider_id FROM logs l, json_each(l.photo_ids) j WHERE j.value = p.id) AS log_provider
       FROM photos p WHERE p.id = ?`,
    )
    .bind(id)
    .first<{ uploaded_by: string; unit_of: string | null; label_of: string | null; log_of: string | null; log_provider: string | null }>();
  if (!row) return null;
  const base = { uploadedBy: row.uploaded_by, logProviderId: null };
  if (row.unit_of) return { ...base, use: "unit", thingId: row.unit_of };
  if (row.label_of) return { ...base, use: "label", thingId: row.label_of };
  if (row.log_of) return { ...base, use: "log", thingId: row.log_of, logProviderId: row.log_provider };
  return { ...base, use: "none", thingId: null };
}

/** True only for a photo this person uploaded that is not attached to anything yet. */
export async function isOwnUnusedPhoto(db: D1Database, id: string, personId: string): Promise<boolean> {
  const found = await findPhotoUse(db, id);
  return found !== null && found.use === "none" && found.uploadedBy === personId;
}

export const photoRoutes = new Hono<AppEnv>();

// The phone's script sends the shrunk photo as the whole request body and gets back its id.
photoRoutes.post("/photos", async (c) => {
  // The shared cross-site check only looks at form posts. Photos are sent by script, so this route
  // checks the Origin header itself (spec section 11).
  if (c.req.header("origin") !== new URL(c.req.url).origin) throw new HTTPException(403);

  const me = await signedIn(c);
  if (!me) return c.json({ error: "Sign in to add a photo." }, 401);

  // Spec section 11 asks for 20 a minute per session. Counting per person is the same for a tech
  // with one phone and stricter for one with two.
  if (!(await c.env.PHOTO_LIMITER.limit({ key: me.personId })).success) {
    return c.json({ error: "Too many photos in a minute. Wait a moment, then try again." }, 429);
  }

  // Refuse early when the size is declared. The platform caps an undeclared body at 100 MB.
  if (Number(c.req.header("content-length") ?? 0) > MAX_PHOTO_BYTES) {
    return c.json({ error: "That photo is too large." }, 413);
  }
  const bytes = new Uint8Array(await c.req.arrayBuffer());
  if (bytes.length > MAX_PHOTO_BYTES) return c.json({ error: "That photo is too large." }, 413);
  if (!isJpeg(bytes)) return c.json({ error: "Only JPEG photos can be added." }, 415);

  return c.json({ id: await savePhoto(c.env, me.personId, bytes) }, 201);
});

photoRoutes.get("/photo/:id", async (c) => {
  const id = c.req.param("id");
  const found = await findPhotoUse(c.env.DB, id);
  if (!found) return c.notFound();

  const me = await signedIn(c);
  let use: PhotoUse = { use: "none", uploadedBy: found.uploadedBy };
  if (found.use !== "none") {
    const thing = await getThing(c.env.DB, found.thingId!);
    if (!thing) return c.notFound();
    // A tap pass never changes what a person may see, only whether a visit counts as verified.
    const access = accessFor(me, { thing }, null);
    use = found.use === "log" ? { use: "log", access, logProviderId: found.logProviderId } : { use: found.use, access };
  }
  // A photo someone may not see looks the same as one that does not exist.
  if (!canSeePhoto(me, use)) return c.notFound();

  const object = await c.env.PHOTOS.get(id);
  if (!object) return c.notFound();
  return c.body(object.body, 200, { "content-type": "image/jpeg" });
});
```

```js file=public/photo.js
// Takes a photo on the phone, shrinks it and uploads it (spec sections 4.1 and 11).
// Redrawing the picture as a new JPEG also removes embedded data such as the GPS location.
//
// Markup it expects, for a hidden field named unit_photo_id:
//   <input type="file" accept="image/*" capture="environment" data-photo="unit_photo_id">
//   <input type="hidden" name="unit_photo_id">
//   <p id="unit_photo_id-status"></p>  <img id="unit_photo_id-preview" hidden>

const MAX_SIDE = 1600;
const MAX_BYTES = 2 * 1024 * 1024;

async function shrink(file) {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.85, 0.7, 0.5]) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= MAX_BYTES) return blob;
  }
  throw new Error("That photo is too large.");
}

for (const input of document.querySelectorAll("input[data-photo]")) {
  const name = input.dataset.photo;
  const hidden = input.form.elements.namedItem(name);
  const status = document.getElementById(`${name}-status`);
  const preview = document.getElementById(`${name}-preview`);
  const submit = input.form.querySelector('button[type="submit"]');

  input.addEventListener("change", async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    status.textContent = "Adding the photo...";
    submit.disabled = true;
    try {
      const body = await shrink(file);
      const res = await fetch("/photos", { method: "POST", headers: { "content-type": "image/jpeg" }, body });
      const reply = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(reply.error || "The photo did not upload.");
      hidden.value = reply.id;
      preview.src = `/photo/${reply.id}`;
      preview.hidden = false;
      status.textContent = "Photo added.";
    } catch (error) {
      // The rest of the form is untouched. Choosing the photo again retries (spec section 12).
      const reason = error instanceof TypeError ? "The photo did not upload. Check the connection." : error.message;
      status.textContent = `${reason} Choose the photo again to retry.`;
    } finally {
      submit.disabled = false;
    }
  });
}
```

```tsx file=src/index.tsx
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnv } from "./env";
import { Layout } from "./pages/layout";
import { photoRoutes } from "./records/photos";
import { signinRoutes } from "./signin/routes";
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
app.route("/", signinRoutes);
app.route("/", photoRoutes);

app.notFound((c) =>
  c.html(
    <Layout title="Page not found">
      <h1>Page not found</h1>
      <p>There is nothing at this address.</p>
      <p>
        <a href="/">Go to the home page</a>
      </p>
    </Layout>,
    404,
  ),
);

app.onError((error, c) => {
  // A refused cross-site form gets a page in plain words instead of the bare text "Forbidden".
  if (error instanceof HTTPException && error.status === 403) {
    return c.html(
      <Layout title="Not accepted">
        <h1>That was not accepted</h1>
        <p>It did not come from this site. Go back, reload the page and try again.</p>
        <p>
          <a href="/">Go to the home page</a>
        </p>
      </Layout>,
      403,
    );
  }
  // Other deliberate refusals keep their own response. Server errors never pass through.
  if (error instanceof HTTPException && error.status < 500) return error.getResponse();
  console.error(
    JSON.stringify({ event: "unhandled_error", path: new URL(c.req.url).pathname, message: String(error) }),
  );
  return c.html(
    <Layout title="Something went wrong">
      <h1>Something went wrong</h1>
      <p>Sorry, this page did not load. Please try again in a moment.</p>
      <p>
        <a href="/">Go to the home page</a>
      </p>
    </Layout>,
    500,
  );
});

export default app;
```

- [ ] **Step 4: Run every test and the type check**

Run: `npm test`
Expected: PASS, 180 tests, including 11 in `test/photos.test.ts`.

Run: `npm run typecheck`
Expected: exits 0.

Run: `node --check public/photo.js`
Expected: prints nothing and exits 0.

- [ ] **Step 5: Commit**

```bash
git add src/records/photos.ts public/photo.js src/index.tsx test/photos.test.ts
git commit -m "Add photo upload, storage in R2, and serving by access"
```

---

### Task 10: Tag setup

Change recorded during execution (2026-11-26): the task review found that no test reached the guard inside `setUpTag` that makes a second setup of the same tag write nothing. A test now calls it twice directly.

Change recorded during execution (2026-11-26, final security review): a photo that setup refuses is cleared from the form, so pressing Confirm again does not repeat the same error.

**Files:**
- Create: `src/records/setup.tsx`, `src/pages/format.ts`, `src/pages/photo-input.tsx`, `test/setup.test.ts`
- Modify: `src/tags/routes.tsx` (removes the temporary setup page, exports `notActive`), `src/index.tsx`, `public/app.css`

**Interfaces:**
- Consumes: everything from Tasks 4 to 9.
- Produces: `viewerTimeZone(c)` and `formatDate(ms, timeZone, withTime = true)` from `src/pages/format.ts`, `PhotoInput({ name, label, value? })` from `src/pages/photo-input.tsx`, `notActive(c)` from `src/tags/routes.tsx`, and `setupRoutes` with `GET /setup/:uid` and `POST /setup/:uid`. Also `setUpTag(db, ...)`, the single-transaction write.
- Form fields posted to `POST /setup/:uid`: `kind_id`, `field_manufacturer`, `field_model`, `field_serial`, `field_year_made`, `unit_photo_id`, `label_photo_id`, `place` (a home's id or `new`) and `new_place_label`.

- [ ] **Step 1: Write the failing test**

```ts file=test/setup.test.ts
import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setUpTag } from "../src/records/setup";
import { listKinds } from "../src/records/things";
import { getTag } from "../src/tags/registry";
import { simulateTap } from "../src/tags/simulator";
import { BASE, Browser, codeSentTo, signedInAs } from "./browser";
import { FURNACE, addBlankTag, addPerson, addPhoto, addProvider, addProviderWithThing } from "./seed";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

afterEach(() => vi.restoreAllMocks());

/** Simulates a tap on the tag and opens the link in this browser, as scanning the QR would. */
async function tap(browser: Browser, uid: string): Promise<void> {
  await browser.get((await simulateTap(env, BASE, uid))!);
}

async function uploadPhoto(browser: Browser): Promise<string> {
  const res = await browser.send("/photos", {
    method: "POST",
    body: JPEG,
    headers: { "content-type": "image/jpeg", origin: BASE },
  });
  return (await res.json<{ id: string }>()).id;
}

/** A signed-in tech standing at a blank tag, by default having just tapped it. */
async function techAtBlankTag(opts: { tapped?: boolean } = {}) {
  const providerId = await addProvider("Demo Heating & Air");
  const tech = await addPerson({ id: providerId, role: "tech" });
  const browser = await signedInAs(tech.id);
  const uid = await addBlankTag();
  if (opts.tapped !== false) await tap(browser, uid);
  return { providerId, techId: tech.id, browser, uid };
}

async function confirm(browser: Browser, uid: string, fields: Record<string, string> = {}): Promise<Response> {
  return browser.post(`/setup/${uid}`, {
    kind_id: FURNACE,
    field_manufacturer: "Carrier",
    field_model: "59SC5",
    field_serial: "SN-777",
    field_year_made: "2019",
    unit_photo_id: await uploadPhoto(browser),
    label_photo_id: "",
    place: "new",
    new_place_label: "12 Oak Street",
    ...fields,
  });
}

const count = async (table: string) =>
  (await env.DB.prepare(`SELECT count(*) AS n FROM ${table}`).first<{ n: number }>())!.n;

describe("the setup page, by who is looking (spec section 7, rows 2 to 4)", () => {
  it("asks a visitor who is not signed in to sign in, and shows no form", async () => {
    const uid = await addBlankTag();
    const browser = new Browser();
    await tap(browser, uid);
    const page = await (await browser.get(`/setup/${uid}`)).text();
    expect(page).toContain("This tag is not set up yet.");
    expect(page).toContain(`href="/signin?next=%2Fsetup%2F${uid}"`);
    expect(page).not.toContain("Confirm setup");
  });

  it("shows a signed-in person who is not a tech only that it is not set up", async () => {
    const person = await addPerson();
    const browser = await signedInAs(person.id);
    const uid = await addBlankTag();
    await tap(browser, uid);
    const page = await (await browser.get(`/setup/${uid}`)).text();
    expect(page).toContain("This tag is not set up yet.");
    expect(page).not.toContain("Sign in");
    expect(page).not.toContain("Confirm setup");
  });

  it("tells a tech without a tap pass that setup needs a tap", async () => {
    const { browser, uid } = await techAtBlankTag({ tapped: false });
    const page = await (await browser.get(`/setup/${uid}`)).text();
    expect(page).toContain("Setting it up needs a fresh tap.");
    expect(page).not.toContain("Confirm setup");
  });

  it("shows a tech with a tap pass the setup form", async () => {
    const { browser, uid } = await techAtBlankTag();
    const page = await (await browser.get(`/setup/${uid}`)).text();
    expect(page).toContain("Set up this tag");
    expect(page).toContain("Air conditioner");
    expect(page).toContain("Serial number");
    expect(page).toContain('data-photo="unit_photo_id"');
    expect(page).toContain("A new home");
    expect(page).toContain('<script src="/photo.js" defer="">');
  });
});

describe("confirming setup (spec section 8.2)", () => {
  it("creates the home, the system, the tag link, the grant and the setup entry together", async () => {
    const { browser, uid, providerId, techId } = await techAtBlankTag();
    const unit = await uploadPhoto(browser);
    const label = await uploadPhoto(browser);
    const res = await confirm(browser, uid, { unit_photo_id: unit, label_photo_id: label, field_serial: "" });

    expect(res.status).toBe(303);
    const thingId = res.headers.get("location")!.replace("/s/", "");
    expect(await getTag(env.DB, uid)).toMatchObject({ status: "active", thing_id: thingId });

    const thing = await env.DB.prepare("SELECT * FROM things WHERE id = ?").bind(thingId).first<Record<string, unknown>>();
    expect(thing).toMatchObject({
      kind_id: FURNACE,
      name: "Furnace",
      unit_photo_id: unit,
      label_photo_id: label,
      service_provider_id: providerId,
      created_by_provider_id: providerId,
    });
    // An empty box is left out.
    expect(JSON.parse(thing!.details as string)).toEqual({ manufacturer: "Carrier", model: "59SC5", year_made: "2019" });

    const place = await env.DB.prepare("SELECT * FROM places WHERE id = ?").bind(thing!.place_id).first();
    expect(place).toMatchObject({ label: "12 Oak Street", owner_person_id: null, created_by_provider_id: providerId });

    const grant = await env.DB.prepare("SELECT * FROM grants WHERE thing_id = ?").bind(thingId).first();
    expect(grant).toMatchObject({ provider_id: providerId, scope: "service", granted_by: "setup", revoked_at: null });

    const pass = await env.DB.prepare("SELECT created_at FROM tap_passes WHERE tag_uid = ?").bind(uid).first<{ created_at: number }>();
    const log = await env.DB.prepare("SELECT * FROM logs WHERE thing_id = ?").bind(thingId).first<Record<string, unknown>>();
    expect(log).toMatchObject({
      type: "setup",
      author_person_id: techId,
      author_provider_id: providerId,
      verified_on_site: 1,
      tap_started_at: pass!.created_at,
    });
    expect(JSON.parse(log!.card as string)).toEqual({ tag_uid: uid });
  });

  it("offers the tech's recent homes and adds a system to the one chosen", async () => {
    const { browser, uid } = await techAtBlankTag();
    const first = await confirm(browser, uid);
    const placeId = (await env.DB.prepare("SELECT place_id FROM things WHERE id = ?")
      .bind(first.headers.get("location")!.replace("/s/", ""))
      .first<{ place_id: string }>())!.place_id;

    const second = await addBlankTag();
    await tap(browser, second);
    const page = await (await browser.get(`/setup/${second}`)).text();
    expect(page).toContain(`value="${placeId}"`);
    expect(page).toContain("12 Oak Street (Furnace)");

    const res = await confirm(browser, second, { place: placeId });
    const thingId = res.headers.get("location")!.replace("/s/", "");
    const row = await env.DB.prepare("SELECT place_id FROM things WHERE id = ?").bind(thingId).first<{ place_id: string }>();
    expect(row?.place_id).toBe(placeId);
  });

  it("refuses a home that another provider created", async () => {
    const other = await addProviderWithThing();
    const { browser, uid } = await techAtBlankTag();
    const res = await confirm(browser, uid, { place: other.placeId });
    expect(res.status).toBe(400);
    expect(await res.text()).toContain("Choose the home again.");
    expect((await getTag(env.DB, uid))?.status).toBe("blank");
  });

  it("keeps what was typed and explains what is missing", async () => {
    const { browser, uid } = await techAtBlankTag();
    const res = await confirm(browser, uid, { unit_photo_id: "", field_model: "XR-15" });
    expect(res.status).toBe(400);
    const page = await res.text();
    expect(page).toContain("Add a photo of the unit.");
    expect(page).toContain('value="XR-15"');
  });

  it("asks for the kind, and for a year made with four digits", async () => {
    const { browser, uid } = await techAtBlankTag();
    expect(await (await confirm(browser, uid, { kind_id: "" })).text()).toContain("Choose what kind of system this is.");
    expect(await (await confirm(browser, uid, { field_year_made: "19" })).text()).toContain("four digits");
  });

  it("refuses a photo that someone else uploaded", async () => {
    const someone = await addPerson();
    const { browser, uid } = await techAtBlankTag();
    const res = await confirm(browser, uid, { unit_photo_id: await addPhoto(someone.id) });
    expect(res.status).toBe(400);
    expect(await res.text()).toContain("Take the photo of the unit again.");
  });

  it("makes one system when Confirm is pressed twice", async () => {
    const { browser, uid } = await techAtBlankTag();
    const unit = await uploadPhoto(browser);
    const first = await confirm(browser, uid, { unit_photo_id: unit });
    const second = await confirm(browser, uid, { unit_photo_id: unit });
    expect(second.headers.get("location")).toBe(first.headers.get("location"));
    const row = await env.DB.prepare("SELECT count(*) AS n FROM things WHERE unit_photo_id = ?").bind(unit).first<{ n: number }>();
    expect(row?.n).toBe(1);
  });

  it("refuses to set up without a tap pass", async () => {
    const { browser, uid } = await techAtBlankTag({ tapped: false });
    const res = await confirm(browser, uid);
    expect(res.status).toBe(403);
    expect((await getTag(env.DB, uid))?.status).toBe("blank");
  });

  it("writes nothing at all when one part of setup fails (spec section 12)", async () => {
    const { browser, uid } = await techAtBlankTag();
    const before = { places: await count("places"), things: await count("things"), grants: await count("grants") };
    vi.spyOn(console, "error").mockImplementation(() => {});
    await env.DB.prepare("ALTER TABLE logs RENAME TO logs_off").run();
    try {
      expect((await confirm(browser, uid)).status).toBe(500);
    } finally {
      await env.DB.prepare("ALTER TABLE logs_off RENAME TO logs").run();
    }
    expect({ places: await count("places"), things: await count("things"), grants: await count("grants") }).toEqual(before);
    expect((await getTag(env.DB, uid))?.status).toBe("blank");
  });
});

describe("other setup addresses", () => {
  it("sends a set-up tag's setup page to its system", async () => {
    const { tagUid, thingId } = await addProviderWithThing();
    const res = await new Browser().get(`/setup/${tagUid}`);
    expect(res.headers.get("location")).toBe(`/s/${thingId}`);
  });

  it("shows the neutral card for an unknown or retired tag", async () => {
    expect((await new Browser().get("/setup/FF00000000EEEE")).status).toBe(404);
    const uid = await addBlankTag();
    await env.DB.prepare("UPDATE tags SET status = 'retired' WHERE uid = ?").bind(uid).run();
    expect(await (await new Browser().get(`/setup/${uid}`)).text()).toContain("This tag is not active.");
  });
});

describe("tap, then sign in (spec sections 5.7 and 8.1)", () => {
  it("keeps the tap pass through sign-in, so the tech does not tap again", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const providerId = await addProvider();
    const tech = await addPerson({ id: providerId, role: "tech" });
    const uid = await addBlankTag();
    const browser = new Browser();
    await tap(browser, uid);
    expect(await (await browser.get(`/setup/${uid}`)).text()).toContain("Sign in");

    const next = `/setup/${uid}`;
    await browser.post("/signin", { email: tech.email, next });
    const signedIn = await browser.post("/signin/code", { email: tech.email, code: codeSentTo(logSpy, tech.email), next });
    expect(signedIn.headers.get("location")).toBe(next);
    expect(await (await browser.get(next)).text()).toContain("Set up this tag");
  });
});

describe("setUpTag (spec section 8.2, step 6)", () => {
  it("writes nothing the second time for the same tag, even when called directly", async () => {
    const providerId = await addProvider();
    const tech = await addPerson({ id: providerId, role: "tech" });
    const uid = await addBlankTag();
    const [kind] = await listKinds(env.DB);
    const me = { personId: tech.id, email: tech.email, name: "Test person", providerId };
    const now = Date.now();
    const pass = { tag_uid: uid, counter: 1, created_at: now, expires_at: now + 60_000 };
    const setUp = async () =>
      setUpTag(env.DB, {
        uid,
        me,
        providerId,
        pass,
        kind,
        details: {},
        unitPhotoId: await addPhoto(tech.id),
        labelPhotoId: null,
        place: { label: "Second press" },
      });

    expect(await setUp()).toMatch(/^[0-9a-f-]{36}$/);
    const tables = ["places", "things", "grants", "logs"];
    const before = await Promise.all(tables.map(count));
    expect(await setUp()).toBeNull();
    expect(await Promise.all(tables.map(count))).toEqual(before);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- test/setup.test.ts`
Expected: FAIL, because the temporary setup page is still in place and nothing can be confirmed.

- [ ] **Step 3: Write the shared page pieces and the styles**

```ts file=src/pages/format.ts
import type { Context } from "hono";

/**
 * The viewer's time zone, as Cloudflare estimates it from their connection. Tests and local runs
 * have none, so dates there show in UTC.
 */
export function viewerTimeZone(c: Context): string {
  const zone = c.req.raw.cf?.timezone;
  return typeof zone === "string" ? zone : "UTC";
}

/** For example "Nov 26, 2026, 3:04 PM", or "Nov 26, 2026" without the time. */
export function formatDate(ms: number, timeZone: string, withTime = true): string {
  const options: Intl.DateTimeFormatOptions = withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" };
  try {
    return new Intl.DateTimeFormat("en-US", { ...options, timeZone }).format(ms);
  } catch {
    return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(ms);
  }
}
```

```tsx file=src/pages/photo-input.tsx
/**
 * A camera button for one photo. public/photo.js shrinks the picture, uploads it, and puts the
 * photo's id in the hidden field, so the form itself only ever sends ids.
 */
export function PhotoInput(props: { name: string; label: string; value?: string }) {
  return (
    <div class="photo">
      <label>
        {props.label}
        <input type="file" accept="image/*" capture="environment" data-photo={props.name} />
      </label>
      <input type="hidden" name={props.name} value={props.value ?? ""} />
      <p id={`${props.name}-status`} class="hint" aria-live="polite"></p>
      <img
        id={`${props.name}-preview`}
        class="preview"
        alt=""
        src={props.value ? `/photo/${props.value}` : undefined}
        hidden={!props.value}
      />
    </div>
  );
}
```

```css file=public/app.css
:root { color-scheme: light dark; }
body { margin: 0; font: 17px/1.5 system-ui, sans-serif; }
main { max-width: 34rem; margin: 0 auto; padding: 1.25rem; }
h1 { font-size: 1.5rem; line-height: 1.25; }
h2 { font-size: 1.2rem; margin-top: 2rem; }
button, .button {
  display: inline-block; font: inherit; padding: 0.75rem 1.1rem;
  border: 1px solid; border-radius: 0.6rem; background: none;
  color: inherit; text-decoration: none; cursor: pointer;
}
button:disabled { opacity: 0.5; }
form > button[type="submit"] { width: 100%; margin-top: 0.5rem; }
label { display: block; }
input, select, textarea { font: inherit; padding: 0.6rem; width: 100%; box-sizing: border-box; }
fieldset { border: 1px solid; border-radius: 0.6rem; margin: 1rem 0; padding: 0.5rem 1rem 1rem; }
label.choice { display: flex; gap: 0.6rem; align-items: center; padding: 0.4rem 0; }
label.choice input { width: auto; }
table { border-collapse: collapse; width: 100%; }
td, th { text-align: left; padding: 0.4rem 0.5rem 0.4rem 0; vertical-align: middle; }
.ok { color: #0a7d32; }
.warn { color: #a15c00; }
.hint { font-size: 0.9rem; margin: 0.25rem 0; }
.preview, .unit { display: block; max-width: 100%; max-height: 18rem; margin: 0.5rem 0; border-radius: 0.6rem; }
.entry { border-top: 1px solid; padding: 0.75rem 0; }
.qr svg { width: 100%; max-width: 20rem; height: auto; background: #fff; }
.link { overflow-wrap: anywhere; font-family: ui-monospace, monospace; font-size: 0.85rem; }
```

- [ ] **Step 4: Remove the temporary page and write the setup page**

```tsx file=src/tags/routes.tsx
// Tap and QR entry (spec section 5.4).

import { Hono } from "hono";
import type { Context } from "hono";
import { hexToBytes } from "../bytes";
import type { AppEnv } from "../env";
import { Layout } from "../pages/layout";
import { deriveTagKey } from "./keys";
import { parseTagLink } from "./link";
import { issueTapPass } from "./pass";
import { acceptCounter, getTag } from "./registry";
import { verifyMac } from "./sun";

export const tagRoutes = new Hono<AppEnv>();

/** The neutral card for a tag that is unknown or retired. */
export function notActive(c: Context<AppEnv>) {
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
  if (!link) {
    console.log(JSON.stringify({ event: "tap_malformed_link" }));
    return notActive(c);
  }

  const tag = await getTag(c.env.DB, link.uid);
  if (!tag) {
    console.log(JSON.stringify({ event: "tap_unknown_tag", uid: link.uid }));
    return notActive(c);
  }
  if (tag.status === "retired") {
    console.log(JSON.stringify({ event: "tap_retired_tag", uid: link.uid }));
    return notActive(c);
  }

  // A bad or missing signature is never an error. The visit just carries no pass.
  if (link.counter !== undefined && link.mac !== undefined) {
    if (await isFreshTap(c, link.uid, tag.key_version, link.counter, link.mac)) {
      try {
        await issueTapPass(c, link.uid, link.counter);
      } catch (error) {
        // The counter is already used up, so the visit carries no pass but still lands on the right page.
        console.error(JSON.stringify({ event: "tap_pass_failed", uid: link.uid, message: String(error) }));
      }
    }
  }

  // Redirecting to a clean address means a reload does not resubmit the signed link.
  const target = tag.status === "active" && tag.thing_id ? `/s/${tag.thing_id}` : `/setup/${link.uid}`;
  return c.redirect(target, 302);
});
```

```tsx file=src/records/setup.tsx
// Scene 1, tag setup (spec section 8.2), without AI: the tech types the details. Phase 4 adds the
// label reader on top of this same form.

import { Hono } from "hono";
import type { Context } from "hono";
import { accessFor, type Access } from "../access";
import type { AppEnv } from "../env";
import { formatDate, viewerTimeZone } from "../pages/format";
import { Layout } from "../pages/layout";
import { PhotoInput } from "../pages/photo-input";
import { signInLink } from "../signin/routes";
import { signedIn, type SignedIn } from "../signin/session";
import { readTapPass, type TapPass } from "../tags/pass";
import { getTag } from "../tags/registry";
import { notActive } from "../tags/routes";
import { isOwnUnusedPhoto } from "./photos";
import { listKinds, recentPlaces, type Kind, type KindField, type RecentPlace } from "./things";

export const setupRoutes = new Hono<AppEnv>();

const MAX_TEXT = 100;

type SetupValues = {
  kind_id: string;
  fields: Record<string, string>;
  unit_photo_id: string;
  label_photo_id: string;
  /** A recent home's id, or "new". */
  place: string;
  new_place_label: string;
};

/** Every field any kind shows. In version 1 all kinds show the same four. */
function allFields(kinds: Kind[]): KindField[] {
  const seen = new Map<string, KindField>();
  for (const kind of kinds) for (const field of kind.fields) if (!seen.has(field.key)) seen.set(field.key, field);
  return [...seen.values()];
}

function placeName(place: RecentPlace, timeZone: string): string {
  const name = place.label || `Home added ${formatDate(place.created_at, timeZone, false)}`;
  return `${name} (${place.systems})`;
}

function NotSetUp(props: { uid: string; access: Access; me: SignedIn | null }) {
  return (
    <Layout title="Tag not set up yet">
      <h1>This tag is not set up yet.</h1>
      {props.access.view === "setup_needs_tap" ? <p>Setting it up needs a fresh tap. Tap the tag again to start.</p> : null}
      {props.me ? null : (
        <p>
          <a class="button" href={signInLink(`/setup/${props.uid}`)}>
            Sign in
          </a>
        </p>
      )}
    </Layout>
  );
}

function SetupForm(props: {
  uid: string;
  kinds: Kind[];
  places: RecentPlace[];
  values: SetupValues;
  timeZone: string;
  error?: string;
}) {
  const { values } = props;
  return (
    <Layout title="Set up this tag">
      <h1>Set up this tag</h1>
      <p class="ok">Verified tap.</p>
      {props.error ? <p class="warn">{props.error}</p> : null}
      <form method="post" action={`/setup/${props.uid}`}>
        <p>
          <label>
            What is it?
            <select name="kind_id" required>
              <option value="">Choose one</option>
              {props.kinds.map((kind) => (
                <option value={kind.id} selected={kind.id === values.kind_id}>
                  {kind.name}
                </option>
              ))}
            </select>
          </label>
        </p>
        {allFields(props.kinds).map((field) => (
          <p>
            <label>
              {field.label}
              <input
                name={`field_${field.key}`}
                value={values.fields[field.key] ?? ""}
                maxlength={MAX_TEXT}
                inputmode={field.key === "year_made" ? "numeric" : undefined}
                autocomplete="off"
              />
            </label>
          </p>
        ))}
        <PhotoInput name="unit_photo_id" label="Photo of the unit (needed)" value={values.unit_photo_id} />
        <PhotoInput name="label_photo_id" label="Photo of the label (optional)" value={values.label_photo_id} />
        <fieldset>
          <legend>Which home?</legend>
          {props.places.map((place) => (
            <label class="choice">
              <input type="radio" name="place" value={place.id} checked={values.place === place.id} required />
              {placeName(place, props.timeZone)}
            </label>
          ))}
          <label class="choice">
            <input type="radio" name="place" value="new" checked={values.place === "new"} required />A new home
          </label>
          <label>
            Name for a new home, such as the street (optional)
            <input name="new_place_label" value={values.new_place_label} maxlength={MAX_TEXT} />
          </label>
        </fieldset>
        <button type="submit">Confirm setup</button>
      </form>
      <script src="/photo.js" defer></script>
    </Layout>
  );
}

function readValues(body: Record<string, unknown>, fields: KindField[]): SetupValues {
  const text = (key: string) => (typeof body[key] === "string" ? (body[key] as string).trim() : "");
  return {
    kind_id: text("kind_id"),
    fields: Object.fromEntries(fields.map((f) => [f.key, text(`field_${f.key}`)])),
    unit_photo_id: text("unit_photo_id"),
    label_photo_id: text("label_photo_id"),
    place: text("place") || "new",
    new_place_label: text("new_place_label"),
  };
}

/** What is wrong with the form, in plain words, or null when it can be saved. */
async function problemWith(db: D1Database, values: SetupValues, kinds: Kind[], me: SignedIn, providerId: string): Promise<string | null> {
  if (!kinds.some((k) => k.id === values.kind_id)) return "Choose what kind of system this is.";
  if ([...Object.values(values.fields), values.new_place_label].some((v) => v.length > MAX_TEXT)) {
    return `Each box holds up to ${MAX_TEXT} letters.`;
  }
  const year = values.fields.year_made;
  if (year && !/^(19|20)\d\d$/.test(year)) return "Year made should be four digits, like 2019.";
  if (!values.unit_photo_id) return "Add a photo of the unit.";
  if (!(await isOwnUnusedPhoto(db, values.unit_photo_id, me.personId))) return "Take the photo of the unit again.";
  if (values.label_photo_id && !(await isOwnUnusedPhoto(db, values.label_photo_id, me.personId))) {
    return "Take the photo of the label again.";
  }
  if (values.place !== "new") {
    const place = await db
      .prepare("SELECT created_by_provider_id FROM places WHERE id = ?")
      .bind(values.place)
      .first<{ created_by_provider_id: string }>();
    if (place?.created_by_provider_id !== providerId) return "Choose the home again.";
  }
  return null;
}

/**
 * Spec section 8.2, step 6, as one transaction: create the home if new, create the system, link the
 * tag and mark it active, give the provider a grant and the service button, and write the setup
 * entry. Every statement only acts while the tag is still blank, so a second press of Confirm, or
 * two phones at once, changes nothing. Returns the new system's id, or null if the tag was no
 * longer blank.
 */
export async function setUpTag(
  db: D1Database,
  s: {
    uid: string;
    me: SignedIn;
    providerId: string;
    pass: TapPass;
    kind: Kind;
    details: Record<string, string>;
    unitPhotoId: string;
    labelPhotoId: string | null;
    place: { id: string } | { label: string | null };
  },
): Promise<string | null> {
  const now = Date.now();
  const thingId = crypto.randomUUID();
  const placeId = "id" in s.place ? s.place.id : crypto.randomUUID();
  const tagIsBlank = "EXISTS (SELECT 1 FROM tags WHERE uid = ? AND status = 'blank')";
  const tagIsLinked = "EXISTS (SELECT 1 FROM tags WHERE uid = ? AND thing_id = ?)";

  const statements: D1PreparedStatement[] = [];
  if (!("id" in s.place)) {
    statements.push(
      db
        .prepare(`INSERT INTO places (id, label, created_by_provider_id, created_at) SELECT ?, ?, ?, ? WHERE ${tagIsBlank}`)
        .bind(placeId, s.place.label, s.providerId, now, s.uid),
    );
  }
  statements.push(
    db
      .prepare(
        `INSERT INTO things (id, place_id, kind_id, name, details, unit_photo_id, label_photo_id,
           service_provider_id, created_by_provider_id, created_at)
         SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE ${tagIsBlank}`,
      )
      .bind(
        thingId,
        placeId,
        s.kind.id,
        s.kind.name,
        JSON.stringify(s.details),
        s.unitPhotoId,
        s.labelPhotoId,
        s.providerId,
        s.providerId,
        now,
        s.uid,
      ),
    db
      .prepare(
        "UPDATE tags SET status = 'active', thing_id = ?1 WHERE uid = ?2 AND status = 'blank' AND EXISTS (SELECT 1 FROM things WHERE id = ?1)",
      )
      .bind(thingId, s.uid),
    db
      .prepare(
        `INSERT INTO grants (id, thing_id, provider_id, scope, granted_by, created_at)
         SELECT ?, ?, ?, 'service', 'setup', ? WHERE ${tagIsLinked}`,
      )
      .bind(crypto.randomUUID(), thingId, s.providerId, now, s.uid, thingId),
    db
      .prepare(
        `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, photo_ids,
           verified_on_site, tap_started_at, created_at)
         SELECT ?, ?, 'setup', ?, ?, ?, '[]', 1, ?, ? WHERE ${tagIsLinked}`,
      )
      .bind(crypto.randomUUID(), thingId, s.me.personId, s.providerId, JSON.stringify({ tag_uid: s.uid }), s.pass.created_at, now, s.uid, thingId),
  );

  const results = await db.batch(statements);
  return results.at(-1)!.meta.changes === 1 ? thingId : null;
}

/** Loads the tag and decides what this person may do with it. Returns a response when there is nothing to set up. */
async function load(c: Context<AppEnv>) {
  const uid = c.req.param("uid")!.toUpperCase();
  const tag = await getTag(c.env.DB, uid);
  if (!tag || tag.status === "retired") return { response: notActive(c) };
  if (tag.thing_id) return { response: c.redirect(`/s/${tag.thing_id}`, 303) };

  const me = await signedIn(c);
  const pass = await readTapPass(c, uid);
  return { uid, me, pass, access: accessFor(me, { blankTag: uid }, pass) };
}

setupRoutes.get("/setup/:uid", async (c) => {
  const loaded = await load(c);
  if ("response" in loaded) return loaded.response;
  const { uid, me, access } = loaded;
  if (access.view !== "setup" || !me) return c.html(<NotSetUp uid={uid} access={access} me={me} />);

  const empty: SetupValues = { kind_id: "", fields: {}, unit_photo_id: "", label_photo_id: "", place: "new", new_place_label: "" };
  return c.html(
    <SetupForm
      uid={uid}
      kinds={await listKinds(c.env.DB)}
      places={await recentPlaces(c.env.DB, me.personId)}
      values={empty}
      timeZone={viewerTimeZone(c)}
    />,
  );
});

setupRoutes.post("/setup/:uid", async (c) => {
  const loaded = await load(c);
  if ("response" in loaded) return loaded.response;
  const { uid, me, pass, access } = loaded;
  if (access.view !== "setup" || !me || !pass || !access.providerId) {
    return c.html(<NotSetUp uid={uid} access={access} me={me} />, 403);
  }

  const kinds = await listKinds(c.env.DB);
  const values = readValues(await c.req.parseBody(), allFields(kinds));
  const problem = await problemWith(c.env.DB, values, kinds, me, access.providerId);
  if (problem) {
    const places = await recentPlaces(c.env.DB, me.personId);
    return c.html(
      <SetupForm uid={uid} kinds={kinds} places={places} values={values} timeZone={viewerTimeZone(c)} error={problem} />,
      400,
    );
  }

  const kind = kinds.find((k) => k.id === values.kind_id)!;
  // Only the chosen kind's fields are kept, and only those that were filled in.
  const details = Object.fromEntries(kind.fields.map((f) => [f.key, values.fields[f.key]]).filter(([, v]) => v));
  const thingId = await setUpTag(c.env.DB, {
    uid,
    me,
    providerId: access.providerId,
    pass,
    kind,
    details,
    unitPhotoId: values.unit_photo_id,
    labelPhotoId: values.label_photo_id || null,
    place: values.place === "new" ? { label: values.new_place_label || null } : { id: values.place },
  });
  if (thingId) return c.redirect(`/s/${thingId}`, 303);

  // The tag stopped being blank while this form was open, usually from a second press of Confirm.
  const tag = await getTag(c.env.DB, uid);
  return tag?.thing_id ? c.redirect(`/s/${tag.thing_id}`, 303) : notActive(c);
});
```

```tsx file=src/index.tsx
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnv } from "./env";
import { Layout } from "./pages/layout";
import { photoRoutes } from "./records/photos";
import { setupRoutes } from "./records/setup";
import { signinRoutes } from "./signin/routes";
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
app.route("/", signinRoutes);
app.route("/", photoRoutes);
app.route("/", setupRoutes);

app.notFound((c) =>
  c.html(
    <Layout title="Page not found">
      <h1>Page not found</h1>
      <p>There is nothing at this address.</p>
      <p>
        <a href="/">Go to the home page</a>
      </p>
    </Layout>,
    404,
  ),
);

app.onError((error, c) => {
  // A refused cross-site form gets a page in plain words instead of the bare text "Forbidden".
  if (error instanceof HTTPException && error.status === 403) {
    return c.html(
      <Layout title="Not accepted">
        <h1>That was not accepted</h1>
        <p>It did not come from this site. Go back, reload the page and try again.</p>
        <p>
          <a href="/">Go to the home page</a>
        </p>
      </Layout>,
      403,
    );
  }
  // Other deliberate refusals keep their own response. Server errors never pass through.
  if (error instanceof HTTPException && error.status < 500) return error.getResponse();
  console.error(
    JSON.stringify({ event: "unhandled_error", path: new URL(c.req.url).pathname, message: String(error) }),
  );
  return c.html(
    <Layout title="Something went wrong">
      <h1>Something went wrong</h1>
      <p>Sorry, this page did not load. Please try again in a moment.</p>
      <p>
        <a href="/">Go to the home page</a>
      </p>
    </Layout>,
    500,
  );
});

export default app;
```

- [ ] **Step 5: Run every test and the type check**

Run: `npm test`
Expected: PASS, 197 tests, including 17 in `test/setup.test.ts`.

Run: `npm run typecheck`
Expected: exits 0.

- [ ] **Step 6: Commit**

```bash
git add src/records/setup.tsx src/pages/format.ts src/pages/photo-input.tsx src/tags/routes.tsx src/index.tsx public/app.css test/setup.test.ts
git commit -m "Add the tag setup page, replacing the temporary one"
```

---

### Task 11: The system page and the visit log

Change recorded during execution (2026-11-26, final security review): a repeated Confirm only matches an entry on the same system, and a test checks that verified on site, the tap time and the provider are never taken from the form.

**Files:**
- Create: `src/records/system.tsx`, `test/system.test.ts`, `test/scenes.test.ts`
- Modify: `src/pages/layout.tsx` (adds `APP_NAME`), `src/index.tsx`

**Interfaces:**
- Consumes: everything from Tasks 4 to 10.
- Produces: `APP_NAME` from `src/pages/layout.tsx`, `draftCard(note): VisitCard` (Phase 4 adds the AI call inside it), and `systemRoutes` with `GET /s/:thingId`, `POST /s/:thingId/log/draft` and `POST /s/:thingId/logs`.
- Form fields posted to `POST /s/:thingId/logs`: `draft_id` (made by the card page, and used as the entry's id so a second press of Confirm saves nothing new), `note`, `photo_id`, `summary`, `work_done` and `parts` (one item per line) and `follow_up`.

- [ ] **Step 1: Write the failing tests**

```ts file=test/system.test.ts
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { simulateTap } from "../src/tags/simulator";
import { BASE, Browser, signedInAs } from "./browser";
import { addPerson, addPhoto, addProviderWithThing } from "./seed";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

async function tap(browser: Browser, uid: string): Promise<Response> {
  return browser.get((await simulateTap(env, BASE, uid))!);
}

async function uploadPhoto(browser: Browser): Promise<string> {
  const res = await browser.send("/photos", { method: "POST", body: JPEG, headers: { "content-type": "image/jpeg", origin: BASE } });
  return (await res.json<{ id: string }>()).id;
}

/** Writes a note, makes the card, and returns the card page's fields so a test can confirm them. */
async function draft(browser: Browser, thingId: string, note: string, photoId = ""): Promise<Record<string, string>> {
  const page = await (await browser.post(`/s/${thingId}/log/draft`, { note, photo_id: photoId })).text();
  const draftId = page.match(/name="draft_id" value="([^"]+)"/)![1];
  return { draft_id: draftId, note, photo_id: photoId, summary: note, work_done: "", parts: "", follow_up: "" };
}

const visits = async (thingId: string) =>
  (await env.DB.prepare("SELECT * FROM logs WHERE thing_id = ? AND type = 'visit' ORDER BY rowid").bind(thingId).all<Record<string, unknown>>())
    .results;

describe("the system page, by who is looking (spec section 7, rows 1 and 5 to 8)", () => {
  it("row 1: shows a visitor who is not signed in the minimal card, by tap or QR", async () => {
    const { thingId, tagUid, unitPhotoId } = await addProviderWithThing();
    const browser = new Browser();
    expect((await tap(browser, tagUid)).headers.get("location")).toBe(`/s/${thingId}`);
    const page = await (await browser.get(`/s/${thingId}`)).text();
    expect(page).toContain(`src="/photo/${unitPhotoId}"`);
    expect(page).toContain("Maintained with Home systems demo by Test Heating.");
    expect(page).toContain(`href="/signin?next=%2Fs%2F${thingId}"`);
    expect(page).not.toContain("SN-12345");
    expect(page).not.toContain("Make log card");
  });

  it("row 5: shows the provider's tech with a fresh tap the record, verified on site", async () => {
    const { thingId, tagUid, techId } = await addProviderWithThing();
    const browser = await signedInAs(techId);
    await tap(browser, tagUid);
    const page = await (await browser.get(`/s/${thingId}`)).text();
    expect(page).toContain("SN-12345");
    expect(page).toContain("Verified on site.");
    expect(page).toContain("Make log card");
    expect(page).toContain("Tag placed");
  });

  it("row 6: shows the same tech arriving by QR the record, not verified on site", async () => {
    const { thingId, techId } = await addProviderWithThing();
    const page = await (await (await signedInAs(techId)).get(`/s/${thingId}`)).text();
    expect(page).toContain("SN-12345");
    expect(page).toContain("Not verified on site. Tap the tag to mark this visit verified.");
    expect(page).toContain("Make log card");
  });

  it("row 7: shows a tech from another provider, or anyone else signed in, the minimal card", async () => {
    const { thingId, tagUid } = await addProviderWithThing();
    const other = await addProviderWithThing();
    for (const personId of [other.techId, (await addPerson()).id]) {
      const browser = await signedInAs(personId);
      await tap(browser, tagUid);
      const page = await (await browser.get(`/s/${thingId}`)).text();
      expect(page).toContain("Maintained with Home systems demo by Test Heating.");
      expect(page).not.toContain("SN-12345");
      expect(page).not.toContain("Sign in");
    }
  });

  it("row 8: shows the owner everything with provider names, and no log form", async () => {
    const { thingId, placeId } = await addProviderWithThing();
    const owner = await addPerson();
    await env.DB.prepare("UPDATE places SET owner_person_id = ? WHERE id = ?").bind(owner.id, placeId).run();
    const page = await (await (await signedInAs(owner.id)).get(`/s/${thingId}`)).text();
    expect(page).toContain("SN-12345");
    expect(page).toContain("Tag placed</strong>");
    expect(page).toContain(", Test Heating");
    expect(page).not.toContain("Make log card");
  });

  it("says so for a system that does not exist", async () => {
    const res = await new Browser().get("/s/no-such-system");
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("This system was not found.");
  });
});

describe("logging a visit (spec section 8.3)", () => {
  it("turns the note into a card the tech can check, with the note as its summary", async () => {
    const { thingId, techId } = await addProviderWithThing();
    const page = await (await (await signedInAs(techId)).post(`/s/${thingId}/log/draft`, { note: "Replaced the filter." })).text();
    expect(page).toContain("Check the log card");
    expect(page).toMatch(/<textarea name="summary"[^>]*>Replaced the filter.<\/textarea>/);
    expect(page).toMatch(/name="draft_id" value="[0-9a-f-]{36}"/);
  });

  it("asks for a note before making a card", async () => {
    const { thingId, techId } = await addProviderWithThing();
    const res = await (await signedInAs(techId)).post(`/s/${thingId}/log/draft`, { note: "  " });
    expect(res.status).toBe(400);
    expect(await res.text()).toContain("Type a note about the visit first.");
  });

  it("saves a visit after a fresh tap as verified on site, with the tap's start time", async () => {
    const { thingId, tagUid, techId, providerId } = await addProviderWithThing();
    const browser = await signedInAs(techId);
    await tap(browser, tagUid);
    const fields = await draft(browser, thingId, "Cleaned the burners.");
    const res = await browser.post(`/s/${thingId}/logs`, {
      ...fields,
      summary: "Cleaned burners",
      work_done: "Cleaned burners\n\n Checked flame ",
      parts: "Filter 16x25",
      follow_up: "Replace igniter next year",
    });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(`/s/${thingId}`);

    const pass = await env.DB.prepare("SELECT created_at FROM tap_passes WHERE tag_uid = ?").bind(tagUid).first<{ created_at: number }>();
    const [log] = await visits(thingId);
    expect(log).toMatchObject({
      author_person_id: techId,
      author_provider_id: providerId,
      raw_note: "Cleaned the burners.",
      verified_on_site: 1,
      tap_started_at: pass!.created_at,
    });
    expect(JSON.parse(log.card as string)).toEqual({
      summary: "Cleaned burners",
      work_done: ["Cleaned burners", "Checked flame"],
      parts: ["Filter 16x25"],
      follow_up: "Replace igniter next year",
    });

    const page = await (await browser.get(`/s/${thingId}`)).text();
    expect(page).toContain("Checked flame");
    expect(page).toContain("Follow-up: Replace igniter next year");
  });

  it("saves a visit without a tap as not verified, with no tap start time", async () => {
    const { thingId, techId } = await addProviderWithThing();
    const browser = await signedInAs(techId);
    await browser.post(`/s/${thingId}/logs`, await draft(browser, thingId, "Checked the thermostat."));
    const [log] = await visits(thingId);
    expect(log).toMatchObject({ verified_on_site: 0, tap_started_at: null });
  });

  it("uses the note as the summary when the summary is left empty", async () => {
    const { thingId, techId } = await addProviderWithThing();
    const browser = await signedInAs(techId);
    await browser.post(`/s/${thingId}/logs`, { ...(await draft(browser, thingId, "Topped up refrigerant.")), summary: "" });
    expect(JSON.parse((await visits(thingId))[0].card as string).summary).toBe("Topped up refrigerant.");
  });

  it("attaches a photo the tech uploaded", async () => {
    const { thingId, techId } = await addProviderWithThing();
    const browser = await signedInAs(techId);
    const photoId = await uploadPhoto(browser);
    await browser.post(`/s/${thingId}/logs`, await draft(browser, thingId, "Photo of the new part.", photoId));
    expect(JSON.parse((await visits(thingId))[0].photo_ids as string)).toEqual([photoId]);
    expect(await (await browser.get(`/s/${thingId}`)).text()).toContain(`src="/photo/${photoId}"`);
  });

  it("refuses a photo someone else uploaded", async () => {
    const { thingId, techId } = await addProviderWithThing();
    const someone = await addPerson();
    const browser = await signedInAs(techId);
    const res = await browser.post(`/s/${thingId}/logs`, await draft(browser, thingId, "Note.", await addPhoto(someone.id)));
    expect(res.status).toBe(400);
    expect(await res.text()).toContain("Take the photo again.");
    expect(await visits(thingId)).toHaveLength(0);
  });

  it("saves one entry when Confirm is pressed twice", async () => {
    const { thingId, techId } = await addProviderWithThing();
    const browser = await signedInAs(techId);
    const fields = await draft(browser, thingId, "Twice.");
    expect((await browser.post(`/s/${thingId}/logs`, fields)).status).toBe(303);
    expect((await browser.post(`/s/${thingId}/logs`, fields)).status).toBe(303);
    expect(await visits(thingId)).toHaveLength(1);
  });

  it("lets nobody else make a card or log a visit", async () => {
    const { thingId } = await addProviderWithThing();
    const other = await addProviderWithThing();
    for (const browser of [new Browser(), await signedInAs(other.techId), await signedInAs((await addPerson()).id)]) {
      expect((await browser.post(`/s/${thingId}/log/draft`, { note: "x" })).status).toBe(403);
      const res = await browser.post(`/s/${thingId}/logs`, { draft_id: crypto.randomUUID(), note: "x", summary: "x" });
      expect(res.status).toBe(403);
    }
    expect(await visits(thingId)).toHaveLength(0);
  });
});
```

```ts file=test/scenes.test.ts
// Spec section 13: scenes 1 and 2 end to end through the real routes, with the simulator playing
// the tag and the sign-in code read from the printed email.

import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BASE, Browser, codeSentTo } from "./browser";
import { addPerson, addProvider } from "./seed";

afterEach(() => vi.restoreAllMocks());

describe("Phase 2 end to end", () => {
  it("a tech taps a blank tag, signs in, sets it up, taps again and logs a verified visit", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const providerId = await addProvider("Demo Heating & Air");
    const tech = await addPerson({ id: providerId, role: "tech" }, "Demo tech");

    // The founder's laptop runs the simulator.
    const laptop = new Browser();
    await laptop.post("/sim/unlock", { token: "test-admin-token" });
    await laptop.post("/sim/tags", {});
    const uid = (await (await laptop.get("/sim")).text()).match(/FF[0-9A-F]{12}/)![0];
    const tapLink = async () => {
      const tapped = await laptop.post(`/sim/tags/${uid}/tap`, {});
      return BASE + `/1/${uid}` + new URL(BASE + tapped.headers.get("location")!).search;
    };

    // The tech's phone scans the first tap and lands on the setup page, not signed in.
    const phone = new Browser();
    expect((await phone.get(await tapLink())).headers.get("location")).toBe(`/setup/${uid}`);
    expect(await (await phone.get(`/setup/${uid}`)).text()).toContain("Sign in");

    // Sign in with an emailed code, then back to setup with the tap pass still valid.
    await phone.post("/signin", { email: tech.email, next: `/setup/${uid}` });
    await phone.post("/signin/code", { email: tech.email, code: codeSentTo(logSpy, tech.email), next: `/setup/${uid}` });
    const form = await (await phone.get(`/setup/${uid}`)).text();
    expect(form).toContain("Set up this tag");
    const furnace = form.match(/<option value="([^"]+)">Furnace<\/option>/)![1];

    const photo = await phone.send("/photos", {
      method: "POST",
      body: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 9, 9]),
      headers: { "content-type": "image/jpeg", origin: BASE },
    });
    const { id: unitPhotoId } = await photo.json<{ id: string }>();
    const setUp = await phone.post(`/setup/${uid}`, {
      kind_id: furnace,
      field_manufacturer: "Lennox",
      field_model: "EL296V",
      field_serial: "5819K12345",
      field_year_made: "2018",
      unit_photo_id: unitPhotoId,
      label_photo_id: "",
      place: "new",
      new_place_label: "40 Elm Road",
    });
    const systemPage = setUp.headers.get("location")!;
    expect(systemPage).toMatch(/^\/s\/[0-9a-f-]{36}$/);

    // A later visit: tap again, type a note, confirm the card.
    expect((await phone.get(await tapLink())).headers.get("location")).toBe(systemPage);
    const page = await (await phone.get(systemPage)).text();
    expect(page).toContain("5819K12345");
    expect(page).toContain("Verified on site.");

    const card = await (await phone.post(`${systemPage}/log/draft`, { note: "Annual service. Replaced the filter.", photo_id: "" })).text();
    const draftId = card.match(/name="draft_id" value="([^"]+)"/)![1];
    const saved = await phone.post(`${systemPage}/logs`, {
      draft_id: draftId,
      note: "Annual service. Replaced the filter.",
      photo_id: "",
      summary: "Annual service",
      work_done: "Replaced the filter",
      parts: "",
      follow_up: "",
    });
    expect(saved.headers.get("location")).toBe(systemPage);

    const history = await (await phone.get(systemPage)).text();
    expect(history).toContain("Annual service");
    expect(history.indexOf("Visit</strong>")).toBeLessThan(history.indexOf("Tag placed</strong>"));

    // The log time the pilot measures (spec section 14) is there to be read.
    const log = await env.DB.prepare("SELECT created_at - tap_started_at AS ms FROM logs WHERE id = ?")
      .bind(draftId)
      .first<{ ms: number }>();
    expect(log!.ms).toBeGreaterThanOrEqual(0);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- test/system.test.ts test/scenes.test.ts`
Expected: FAIL, because the system page does not exist yet.

- [ ] **Step 3: Write the system page**

```tsx file=src/pages/layout.tsx
import { html } from "hono/html";
import type { Child } from "hono/jsx";

/** The product name is not chosen yet (spec, header). Every page that names the app uses this. */
export const APP_NAME = "Home systems demo";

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

```tsx file=src/records/system.tsx
// The system page and scene 2, the visit log (spec sections 8.3 and 9), without AI. The tech's note
// becomes a card the tech can edit, then confirms. Phase 4 adds the note-to-card AI step.

import { Hono } from "hono";
import type { Context } from "hono";
import { accessFor, type Access } from "../access";
import type { AppEnv } from "../env";
import { formatDate, viewerTimeZone } from "../pages/format";
import { APP_NAME, Layout } from "../pages/layout";
import { PhotoInput } from "../pages/photo-input";
import { signInLink } from "../signin/routes";
import { signedIn, type SignedIn } from "../signin/session";
import { readTapPass } from "../tags/pass";
import { isOwnUnusedPhoto } from "./photos";
import { getThing, logsFor, type LogEntry, type ThingRecord, type VisitCard } from "./things";

export const systemRoutes = new Hono<AppEnv>();

const MAX_NOTE = 4000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * The card a note becomes. Phase 4 puts the note-to-card AI call here, and this stays as its
 * fallback for when AI is slow, down or over its daily cap (spec section 8.3, step 5).
 */
export function draftCard(note: string): VisitCard {
  return { summary: note, work_done: [], parts: [], follow_up: "" };
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const lines = (value: unknown) =>
  text(value)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

function VerifiedLine(props: { access: Access }) {
  return props.access.verifiedOnSite ? (
    <p class="ok">Verified on site.</p>
  ) : (
    <p class="warn">Not verified on site. Tap the tag to mark this visit verified.</p>
  );
}

function MinimalCard(props: { thing: ThingRecord; me: SignedIn | null }) {
  const { thing } = props;
  return (
    <Layout title={thing.name}>
      <img class="unit" src={`/photo/${thing.unit_photo_id}`} alt={`The ${thing.kind_name.toLowerCase()}`} />
      <p>
        Maintained with {APP_NAME} by {thing.service_provider_name ?? "its service provider"}.
      </p>
      {props.me ? null : (
        <p>
          <a class="button" href={signInLink(`/s/${thing.id}`)}>
            Sign in
          </a>
        </p>
      )}
    </Layout>
  );
}

function Entry(props: { log: LogEntry; timeZone: string }) {
  const { log } = props;
  const title = { setup: "Tag placed", visit: "Visit", service_request: "Service request", correction: "Correction" }[log.type];
  return (
    <div class="entry">
      <p>
        <strong>{title}</strong>, {formatDate(log.created_at, props.timeZone)}
        {log.provider_name ? `, ${log.provider_name}` : ""}
      </p>
      {log.type === "setup" || log.type === "visit" ? (
        <p class={log.verified_on_site ? "ok" : "warn"}>{log.verified_on_site ? "Verified on site" : "Not verified on site"}</p>
      ) : null}
      {log.card.summary ? <p>{log.card.summary}</p> : null}
      {log.card.work_done?.length ? (
        <>
          <p>Work done:</p>
          <ul>
            {log.card.work_done.map((item) => (
              <li>{item}</li>
            ))}
          </ul>
        </>
      ) : null}
      {log.card.parts?.length ? (
        <>
          <p>Parts:</p>
          <ul>
            {log.card.parts.map((item) => (
              <li>{item}</li>
            ))}
          </ul>
        </>
      ) : null}
      {log.card.follow_up ? <p>Follow-up: {log.card.follow_up}</p> : null}
      {log.photo_ids.map((id) => (
        <img class="preview" src={`/photo/${id}`} alt="Photo from this visit" />
      ))}
    </div>
  );
}

function RecordPage(props: {
  thing: ThingRecord;
  access: Access;
  logs: LogEntry[];
  timeZone: string;
  note?: string;
  error?: string;
}) {
  const { thing, access } = props;
  return (
    <Layout title={thing.name}>
      <h1>{thing.name}</h1>
      <p>{thing.place_label || "Home without a label"}</p>
      <img class="unit" src={`/photo/${thing.unit_photo_id}`} alt={`The ${thing.kind_name.toLowerCase()}`} />
      <table>
        <tbody>
          {thing.fields.map((field) => (
            <tr>
              <th>{field.label}</th>
              <td>{thing.details[field.key] || "Not recorded"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {thing.label_photo_id ? <img class="preview" src={`/photo/${thing.label_photo_id}`} alt="The label" /> : null}

      {access.canLog ? (
        <form method="post" action={`/s/${thing.id}/log/draft`}>
          <h2>Log a visit</h2>
          <VerifiedLine access={access} />
          {props.error ? <p class="warn">{props.error}</p> : null}
          <label>
            What did you do?
            <textarea name="note" rows={4} maxlength={MAX_NOTE} required>
              {props.note ?? ""}
            </textarea>
          </label>
          <p class="hint">You can dictate with the microphone on the keyboard.</p>
          <PhotoInput name="photo_id" label="Photo (optional)" />
          <button type="submit">Make log card</button>
        </form>
      ) : null}

      <h2>History</h2>
      {props.logs.map((log) => (
        <Entry log={log} timeZone={props.timeZone} />
      ))}
      {access.canLog ? <script src="/photo.js" defer></script> : null}
    </Layout>
  );
}

function CardForm(props: {
  thing: ThingRecord;
  access: Access;
  card: VisitCard;
  note: string;
  photoId: string;
  draftId: string;
  error?: string;
}) {
  const { card } = props;
  return (
    <Layout title="Check the log card">
      <h1>Check the log card</h1>
      <VerifiedLine access={props.access} />
      {props.error ? <p class="warn">{props.error}</p> : null}
      <form method="post" action={`/s/${props.thing.id}/logs`}>
        <input type="hidden" name="draft_id" value={props.draftId} />
        <input type="hidden" name="note" value={props.note} />
        <input type="hidden" name="photo_id" value={props.photoId} />
        <label>
          Summary
          <textarea name="summary" rows={3} maxlength={1000} required>
            {card.summary}
          </textarea>
        </label>
        <label>
          Work done, one per line
          <textarea name="work_done" rows={3}>
            {card.work_done.join("\n")}
          </textarea>
        </label>
        <label>
          Parts, one per line
          <textarea name="parts" rows={2}>
            {card.parts.join("\n")}
          </textarea>
        </label>
        <label>
          Follow-up
          <input name="follow_up" value={card.follow_up} maxlength={500} />
        </label>
        {props.photoId ? <img class="preview" src={`/photo/${props.photoId}`} alt="Photo for this visit" /> : null}
        <button type="submit">Confirm</button>
      </form>
      <p>
        <a href={`/s/${props.thing.id}`}>Cancel</a>
      </p>
    </Layout>
  );
}

/** The system, who is looking, and what they may do. Null when there is no such system. */
async function load(c: Context<AppEnv>) {
  const thing = await getThing(c.env.DB, c.req.param("thingId")!);
  if (!thing) return null;
  const me = await signedIn(c);
  const pass = thing.tag_uid ? await readTapPass(c, thing.tag_uid) : null;
  return { thing, me, pass, access: accessFor(me, { thing }, pass) };
}

function notFound(c: Context<AppEnv>) {
  return c.html(
    <Layout title="System not found">
      <h1>This system was not found.</h1>
      <p>
        <a href="/">Go to the home page</a>
      </p>
    </Layout>,
    404,
  );
}

function cannotLog(c: Context<AppEnv>, thingId: string) {
  return c.html(
    <Layout title="Cannot log here">
      <h1>You cannot log a visit on this system.</h1>
      <p>Only the provider that looks after it can.</p>
      <p>
        <a href={`/s/${thingId}`}>Back to the system</a>
      </p>
    </Layout>,
    403,
  );
}

systemRoutes.get("/s/:thingId", async (c) => {
  const loaded = await load(c);
  if (!loaded) return notFound(c);
  const { thing, me, access } = loaded;
  if (access.view === "minimal") return c.html(<MinimalCard thing={thing} me={me} />);
  return c.html(
    <RecordPage thing={thing} access={access} logs={await logsFor(c.env.DB, thing.id, access)} timeZone={viewerTimeZone(c)} />,
  );
});

systemRoutes.post("/s/:thingId/log/draft", async (c) => {
  const loaded = await load(c);
  if (!loaded) return notFound(c);
  const { thing, access } = loaded;
  if (!access.canLog) return cannotLog(c, thing.id);

  const body = await c.req.parseBody();
  const note = text(body.note);
  if (!note || note.length > MAX_NOTE) {
    const logs = await logsFor(c.env.DB, thing.id, access);
    const error = note ? "The note can be up to 4,000 letters." : "Type a note about the visit first.";
    return c.html(<RecordPage thing={thing} access={access} logs={logs} timeZone={viewerTimeZone(c)} note={note} error={error} />, 400);
  }
  return c.html(
    <CardForm thing={thing} access={access} card={draftCard(note)} note={note} photoId={text(body.photo_id)} draftId={crypto.randomUUID()} />,
  );
});

systemRoutes.post("/s/:thingId/logs", async (c) => {
  const loaded = await load(c);
  if (!loaded) return notFound(c);
  const { thing, me, pass, access } = loaded;
  if (!access.canLog || !me) return cannotLog(c, thing.id);

  const body = await c.req.parseBody();
  const draftId = text(body.draft_id);
  const note = text(body.note);
  if (!UUID.test(draftId) || !note || note.length > MAX_NOTE) {
    const logs = await logsFor(c.env.DB, thing.id, access);
    return c.html(
      <RecordPage thing={thing} access={access} logs={logs} timeZone={viewerTimeZone(c)} error="That log card was not complete. Write the note again." />,
      400,
    );
  }

  // The draft id becomes the entry's id, so a second press of Confirm finds the first entry.
  const existing = await c.env.DB.prepare("SELECT thing_id FROM logs WHERE id = ?").bind(draftId).first<{ thing_id: string }>();
  if (existing) return c.redirect(`/s/${existing.thing_id}`, 303);

  const card: VisitCard = {
    summary: text(body.summary) || note,
    work_done: lines(body.work_done),
    parts: lines(body.parts),
    follow_up: text(body.follow_up),
  };
  const photoId = text(body.photo_id);
  const tooLong =
    card.summary.length > 1000 ||
    card.follow_up.length > 500 ||
    [...card.work_done, ...card.parts].some((line) => line.length > 200) ||
    card.work_done.length + card.parts.length > 40;
  const badPhoto = photoId !== "" && !(await isOwnUnusedPhoto(c.env.DB, photoId, me.personId));
  if (tooLong || badPhoto) {
    const error = tooLong ? "Part of the card is too long. Shorten it and confirm again." : "Take the photo again.";
    return c.html(
      <CardForm thing={thing} access={access} card={card} note={note} photoId={badPhoto ? "" : photoId} draftId={draftId} error={error} />,
      400,
    );
  }

  // Verified on site is decided here, from this request's own tap pass, never from the form.
  await c.env.DB.prepare(
    `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, raw_note, card, photo_ids,
       verified_on_site, tap_started_at, created_at)
     VALUES (?, ?, 'visit', ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO NOTHING`,
  )
    .bind(
      draftId,
      thing.id,
      me.personId,
      access.providerId,
      note,
      JSON.stringify(card),
      JSON.stringify(photoId ? [photoId] : []),
      access.verifiedOnSite ? 1 : 0,
      access.verifiedOnSite && pass ? pass.created_at : null,
      Date.now(),
    )
    .run();
  return c.redirect(`/s/${thing.id}`, 303);
});
```

```tsx file=src/index.tsx
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnv } from "./env";
import { Layout } from "./pages/layout";
import { photoRoutes } from "./records/photos";
import { setupRoutes } from "./records/setup";
import { systemRoutes } from "./records/system";
import { signinRoutes } from "./signin/routes";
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
app.route("/", signinRoutes);
app.route("/", photoRoutes);
app.route("/", setupRoutes);
app.route("/", systemRoutes);

app.notFound((c) =>
  c.html(
    <Layout title="Page not found">
      <h1>Page not found</h1>
      <p>There is nothing at this address.</p>
      <p>
        <a href="/">Go to the home page</a>
      </p>
    </Layout>,
    404,
  ),
);

app.onError((error, c) => {
  // A refused cross-site form gets a page in plain words instead of the bare text "Forbidden".
  if (error instanceof HTTPException && error.status === 403) {
    return c.html(
      <Layout title="Not accepted">
        <h1>That was not accepted</h1>
        <p>It did not come from this site. Go back, reload the page and try again.</p>
        <p>
          <a href="/">Go to the home page</a>
        </p>
      </Layout>,
      403,
    );
  }
  // Other deliberate refusals keep their own response. Server errors never pass through.
  if (error instanceof HTTPException && error.status < 500) return error.getResponse();
  console.error(
    JSON.stringify({ event: "unhandled_error", path: new URL(c.req.url).pathname, message: String(error) }),
  );
  return c.html(
    <Layout title="Something went wrong">
      <h1>Something went wrong</h1>
      <p>Sorry, this page did not load. Please try again in a moment.</p>
      <p>
        <a href="/">Go to the home page</a>
      </p>
    </Layout>,
    500,
  );
});

export default app;
```

- [ ] **Step 4: Run every test and the type check**

Run: `npm test`
Expected: PASS, 213 tests, including 15 in `test/system.test.ts` and 1 in `test/scenes.test.ts`.

Run: `npm run typecheck`
Expected: exits 0.

- [ ] **Step 5: Check that the demo build bundles**

```bash
npx wrangler deploy --dry-run --env demo --outdir dist
```

Expected: `Total Upload` of about 200 KiB, and the binding list includes `PHOTOS`, `SIGNIN_LIMITER` and `PHOTO_LIMITER`. Nothing is published. `dist/` is ignored by git.

- [ ] **Step 6: Commit**

```bash
git add src/records/system.tsx src/pages/layout.tsx src/index.tsx test/system.test.ts test/scenes.test.ts
git commit -m "Add the system page and visit logging, with an end-to-end scene test"
```

---

### Task 12: Deploy, check on the iPhone, measure and record

Change recorded during execution (2026-11-27): step 7.7 expected "Not verified on site" after scanning the same QR code again. That was wrong. The server refuses the repeated link, but the browser still holds the valid pass from the fresh scan for 30 minutes, so the page still says "Verified on site". Before applying migration 0002, the demo database was checked read-only (4 blank tags, none linked) and a Time Travel restore point was noted.

This task changes things outside this computer. Each step that does so needs the founder's yes at the time. The founder runs the steps that involve secrets or their own email addresses, in their own terminal, so those never pass through the conversation.

**Files:**
- Modify: `README.md`, `docs/measurements.md`, `docs/superpowers/plans/2026-11-26-stage-0-roadmap.md`

- [ ] **Step 1: Turn on R2 (founder, in the browser)**

In the Cloudflare dashboard, open Storage & databases, then R2, then Overview, and complete the checkout to add R2 to the account. It may ask for a payment card. Usage within 10 GB stored is $0. Optionally, set a budget alert under Billing so any charge sends an email.

- [ ] **Step 2: Create the photo bucket (with the founder's yes)**

```bash
npx wrangler r2 bucket create tap-demo-photos
```

Expected: reports the bucket was created. The name must match `wrangler.jsonc`.

- [ ] **Step 3: Set up Resend (founder)**

1. Create a Resend account at https://resend.com with the founder's main address, the one that plays the tech.
2. Create an API key with sending access only. Copy it.
3. In the founder's own terminal, store it as a secret and paste the key when Wrangler asks:

```bash
npx wrangler secret put RESEND_API_KEY --env demo
```

Expected: reports success. Do not paste the key into the conversation.

- [ ] **Step 4: Apply the migration to the demo database (with the founder's yes)**

```bash
npx wrangler d1 migrations apply DB --env demo --remote
```

Expected: lists `0002_records.sql`, asks for confirmation, and reports it applied. It runs as one transaction: if it fails, nothing changed, so report the error and stop.

- [ ] **Step 5: Deploy (with the founder's yes)**

```bash
npm run deploy:demo
```

Expected: prints `https://tap-demo.peter-hyung-cho.workers.dev`, and the binding list includes `PHOTOS (tap-demo-photos)`, `SIGNIN_LIMITER` and `PHOTO_LIMITER`.

- [ ] **Step 6: Load the demo provider (founder, in their own terminal)**

Replace the two addresses with the founder's main address and the same address with `+office` before the `@`:

```bash
npm run seed -- demo "Demo Heating & Air" <main address> <main address with +office>
```

Expected: Wrangler asks for confirmation before running against the remote database, then `Loaded "Demo Heating & Air" with its tech and office into the demo database.`

- [ ] **Step 7: The iPhone check (founder)**

On the computer, open the simulator at `/sim` on the demo address, press "New blank tag", then "Tap", so its QR code is on screen. Then on the iPhone, with Safari in normal mode, not Private:

1. Scan the QR code with the camera and open the link. Expected: "This tag is not set up yet." and a "Sign in" button.
2. Sign in with the main address. Note whether the phone offers to fill in the code from the email.
3. Expected after sign-in: "Set up this tag" and "Verified tap." **If it says setup needs a fresh tap instead, stop here and record it.** That means the tap pass did not survive sign-in on this phone, and the plan's assumption needs rethinking before the pilot.
4. Choose Furnace, type a model, take a photo of anything as the unit photo, keep "A new home" with a label, and press "Confirm setup". Expected: the system page, with "Verified on site."
5. On the computer, press "Tap" again for the same tag. Scan the new QR code with the camera. **Expected: the system page, still signed in, with "Verified on site."** If it asks to sign in again, record it: the camera opened a different browser context, so a tech would sign in on every tap. Stop and tell the founder before the pilot, because that would sink the 30-second target.
6. Type a note with the keyboard's microphone, add a photo, press "Make log card", then "Confirm". Expected: the visit at the top of History, marked "Verified on site".
7. Scan the same QR code from step 5 again and log another visit. Expected: "Not verified on site".
8. Time steps 5 and 6 together with a stopwatch, from scanning to pressing Confirm.
9. Record the iOS version from Settings, General, About.

An Android check is welcome if the borrowed phone is available, with the same steps.

- [ ] **Step 8: Read the log time from the database**

```bash
npx wrangler d1 execute DB --env demo --remote --command "SELECT (created_at - tap_started_at) / 1000.0 AS seconds FROM logs WHERE type = 'visit' AND tap_started_at IS NOT NULL ORDER BY created_at DESC LIMIT 5"
```

Expected: one row per verified visit from step 7. This is the measure from spec section 14. It counts from the tap to the press of Confirm.

- [ ] **Step 9: Measure processor time on the new pages**

```bash
npx wrangler tail --env demo --format json
```

While it runs, repeat steps 7.5 and 7.6 a few times from the computer's browser. Record `cpuTime` for `GET /s/...`, `GET /setup/...`, `POST /setup/...`, `POST /photos`, `POST /signin/code` and `POST /s/.../logs`. Stop the tail with Ctrl+C.

- [ ] **Step 10: Record the results**

Add this section to the end of `docs/measurements.md`, filling every value from steps 7 to 9:

```markdown
## Phase 2 on the deployed demo

- Date measured:

### iPhone

| Check | Result |
|---|---|
| iOS version | |
| Offered to fill in the emailed code | |
| Setup form after sign-in, without tapping again | |
| Still signed in on a later camera scan | |
| Unit photo taken and uploaded | |
| Dictation into the note box | |
| Scan to Confirm, by stopwatch, in seconds | |
| Tap to Confirm, from the database, in seconds | |

### Processor time on the new pages

| Route | Samples, in ms | Median | Highest |
|---|---|---|---|
| `GET /s/:thingId` | | | |
| `GET /setup/:uid` | | | |
| `POST /setup/:uid` | | | |
| `POST /photos` | | | |
| `POST /signin/code` | | | |
| `POST /s/:thingId/logs` | | | |
```

- [ ] **Step 11: Update the README**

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
| `npm run seed -- <local or demo> "<provider name>" <tech email> <office email>` | Loads the demo provider, its tech and its office. Running it again renames the provider or changes the addresses |

## Local secrets

Local runs need a file named `.dev.vars`, which git ignores. Create it once:

```bash
printf 'TAG_MASTER_V0=%s\nADMIN_TOKEN=%s\n' "$(openssl rand -hex 32)" "$(openssl rand -hex 16)" > .dev.vars
```

`ADMIN_TOKEN` unlocks the tag simulator at `/sim`. Open `.dev.vars` in an editor to read it.

## Local database tables

Before the first `npm run dev`, create the local tables:

```bash
npx wrangler d1 migrations apply DB --local
```

Run the same command again whenever a new file appears in `migrations/`. Without it, the first tap fails with "no such table".

## Signing in on this computer

Load a demo provider once, with made-up addresses:

```bash
npm run seed -- local "Demo Heating & Air" tech@example.com tech+office@example.com
```

Then sign in at http://localhost:8787/signin as `tech@example.com`. Nothing is emailed on this computer. The code appears in the terminal running `npm run dev`, in a line that starts `{"event":"email"`.

Photos are kept in a local copy of the photo storage, next to the local database.

## The deployed demo

- Address: https://tap-demo.peter-hyung-cho.workers.dev
- Simulator: add `/sim` to the address. It needs the admin token.
- Publish a new version: `npm run deploy:demo`
- Apply new database migrations first when there are any: `npx wrangler d1 migrations apply DB --env demo --remote`
- Sign-in codes are emailed through Resend from its test sender, which delivers only to the address the Resend account was made with. Phase 3 adds a domain so anyone can receive them.
- Photos are stored in the R2 bucket `tap-demo-photos`.
````

- [ ] **Step 12: Record Phase 2 in the roadmap**

In `docs/superpowers/plans/2026-11-26-stage-0-roadmap.md`, add a section after "Phase 1 status":

```markdown
## Phase 2 status

Done on <date> and merged into `main`. A tech can set up a tag and log a visit on the deployed demo. Results are in [docs/measurements.md](../../measurements.md).
```

Then strike each note under "Notes carried into Phase 2" that this plan settled, with the plan's own words from "How this plan settles the notes carried from Phase 1", and add any new note the phone check raised.

- [ ] **Step 13: Commit**

```bash
git add README.md docs/measurements.md docs/superpowers/plans/2026-11-26-stage-0-roadmap.md
git commit -m "Record Phase 2 deployment, phone check and measurements"
```

---

## Finishing Phase 2

When every task is done:

1. Run `npm test` and `npm run typecheck` one last time. Both must pass.
2. Ask for the final security review on Opus, covering the whole branch: sign-in, sessions, access, photo serving, the setup transaction and the cross-site checks.
3. Use superpowers:finishing-a-development-branch to merge `phase-2-accounts-records` into `main`, explaining the merge to the founder in plain words.
4. Tell the founder what they can now do on the deployed demo, and report the iPhone results and the measurements.
5. The next step is the detailed plan for Phase 3, which starts with buying the domain.

## Spec coverage for this phase

| Spec section | Covered by |
|---|---|
| 6 data model: `people`, `providers`, `provider_members`, `places`, `kinds`, `things`, `logs`, `grants`, `photos`, `login_codes`, `sessions` | Task 2. `invites` waits for Phase 3 and `ai_usage` for Phase 4 |
| 6 logs append-only by triggers, corrections as new rows | Task 2 |
| 6 kinds seeded at version 1 | Task 2 |
| 7 access rules, one function, one test per row | Task 7, and route-level checks in Tasks 9 to 11 |
| 7 photo visibility | Tasks 7 and 9 |
| 8.1 sign-in | Tasks 3 to 5 |
| 8.2 tag setup, steps 1 to 6, without AI | Task 10. Step 7, the handoff, is Phase 3 |
| 8.3 visit log, without AI | Task 11. The note-to-card AI is Phase 4 |
| 9 routes: `/s/:thingId`, `/setup/:uid`, `/photos`, `/photo/:id`, `/s/:thingId/log/draft`, `/s/:thingId/logs`, `/signin`, `/signin/code`, `/signout` | Tasks 5 and 9 to 11. `/ai/label` is Phase 4. `/s/:thingId/request`, `/claim`, `/home`, `/provider` and `/places/:id/invite` are Phase 3 |
| 11 cookies, cross-site checks, sign-in and photo rate limits, exact limits in the database, JPEG only, 2 MB, shrinking on the phone | Tasks 1, 4, 5 and 9 |
| 12 error handling: plain words, email failure, photo retry, setup in one transaction, apology page | Tasks 1, 5, 9 and 10 |
| 13 tests: access per row, append-only logs, scenes 1 and 2 end to end, sign-in cases | Tasks 2, 4, 5, 7, 10 and 11 |
| 14 log time from `tap_started_at` | Tasks 10 and 11, read in Task 12 |

Not in this phase, by design: AI, the handoff QR and invites, the homeowner's pages, requesting service, the provider's list of homes, the remaining rate limits, the demo data script and the phone checklist. See the roadmap.
