# Demo Sign-In Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the founder run the whole demo on one phone and one laptop without typing an address or a code: one press signs a device in as the Tech, the Homeowner or the Office.

**Architecture:** A small "Demo controls" page sits beside the tag simulator, behind the same admin token, and exists only in the local and demo environments. It signs a browser in as one of three fixed people, and can unlock a second device with a one-time QR code. Two changes also reach the real product: every signed-in page says who is signed in, and the blank-tag dead end found on 2026-12-05 gets a way out.

**Tech Stack:** TypeScript on Cloudflare Workers, Hono 4 with server-rendered JSX, D1, `uqr` for QR codes, the Workers `HTMLRewriter`, Vitest 5 with `@cloudflare/vitest-plugin`.

**Spec:** [Air Concepts demo design](../specs/2026-12-04-air-concepts-demo-design.md), section 18.

| | Status |
|---|---|
| Spec section 18 | Approved by the founder on 2026-12-05 |
| This plan | Approved by the founder on 2026-12-06 |
| The work | Built and on the demo since 2026-12-06. Not yet merged into `main` |

## For the founder: what this plan does

When it is done you can do this on the demo site:

1. On the laptop, open `/sim`, press **Demo controls**, and press **Office**. The laptop is the office.
2. Press **Show a code for a phone**, scan it with the phone, and press **Unlock this device**. You do this once.
3. On the phone, press **Tech** or **Homeowner** whenever you want to switch. The page says in large type which one the phone is.

Every signed-in page also shows who is signed in, in small print at the bottom, such as "Tech, Demo Heating & Air".

About half a day of work. No database change. No tag link or saved record is affected.

### Decisions in this plan for you to accept or reject

| # | Decision | Why |
|---|---|---|
| 1 | The three demo people are the three already in the demo database: the tech and the office from 2026-11-27, and the address you signed in with by mistake on 2026-12-05 as the Homeowner | They exist, and the code then needs only their record numbers. No address goes into the project |
| 2 | One-time phone codes are kept in the existing table for sign-in codes, under a name no email address can have | It keeps the promise of no database change |
| 3 | A phone code stops working when the admin token is replaced | Replacing the token should shut every door at once |
| 4 | The small print says "Homeowner" for anyone signed in who is not a shop member | On 2026-12-05 that one word would have told you the phone was not the tech |
| 5 | Signing out from a page now leads to sign-in for that same page. Today it leads to the front page | It is what makes "Sign in as someone else" return to the tag. It changes the real product, and closes a note carried from plan 1 |
| 6 | This is its own short plan. The spec said the rest of the demo would be one plan | Building can start now, while the mockups for the look and feel wait for your approval |
| 7 | The work goes on a new branch on top of `homeowner-side`, because plan 1 is not merged yet. Plan 1 is merged first, then this | Plan 1's merge stays exactly what was reviewed |
| 8 | On your own computer the three buttons are greyed out until the reset command in the next plan loads the people | The tests load them. Changing the old seed command now would be thrown away |

### What changes for things that already exist

- **Tag links, keys and saved records:** nothing changes.
- **Signing out:** see decision 5.
- **The blank-tag page:** a signed-in person who is not a shop member now reads who they are signed in as, and gets a "Sign in as someone else" button.
- **The simulator's unlock:** lasts seven days, not 12 hours. Local and demo only.
- **One thing to know:** if you sign in by email as the tech or the office after this, the old rule still applies and that person is signed out on every other device. Pressing the button again puts it right.

### Verified before writing

- The admin unlock today is a cookie on `/sim` that lasts 12 hours (`src/tags/simulator.tsx`).
- Email sign-in ends a person's other sessions (`startSession` in `src/signin/session.ts`). `createSession` alone does not.
- Each test file gets its own empty database (`test/apply-migrations.ts`).
- A throwaway test on 2026-12-05 confirmed `HTMLRewriter` can fill a footer on every page from one middleware, with the text escaped and the status, cookies and headers kept. The test was deleted.
- The suite before this plan: 313 tests in 28 files, and the type check is clean.

### Models

The raised table the founder chose for the Air Concepts demo on 2026-12-04.

| Work | Model |
|---|---|
| Tasks 1 to 4, where the task holds the complete code | Sonnet |
| Review of each task, and fixes from a review | Opus |
| Task 5, which needs the founder at each step | Run from the main conversation |
| Final review of the whole branch, with security first | Fable |

## Global Constraints

- No new packages. Runtime dependencies stay `hono` and `uqr`.
- No database migration. Never edit `migrations/0001_tags.sql`, `0002_records.sql`, `0003_kinds_v2.sql` or `0004_homeowner.sql`.
- Nothing changes tag link format version 1, key derivation version 1, the signature check, or any expected value in `test/cmac.test.ts`, `test/sun.test.ts` and `test/keys.test.ts`.
- Demo sign-in and device codes must answer 404 unless `isTestEnv(c.env)` is true. Any `ENV` other than `local` or `demo` counts as production.
- No em dashes in any page text, comment, commit message or document.
- Secrets and personal addresses never enter the repository or the conversation. Never print, read back or commit `.dev.vars`, `TAG_MASTER_V0`, `ADMIN_TOKEN` or `RESEND_API_KEY`.
- Deploying, changing the demo database and pushing to GitHub each need the founder's yes at the time. Approval of this plan is not that yes.
- If a test outside the ones a task names fails, stop and report it. Do not change it.
- Commit after each task with the message the task gives. End each commit message with the Co-Authored-By line your session's instructions give you.

## Before Task 1

Run from the `homeowner-side` worktree:

```bash
git worktree add ../demo-sign-in -b demo-sign-in homeowner-side
cd ../demo-sign-in && npm install && npm test && npm run typecheck
```

Expected: 313 tests pass in 28 files, and the type check prints nothing. All tasks run in `.claude/worktrees/demo-sign-in`.

## File structure

| File | Change | Responsibility |
|---|---|---|
| `src/signin/routes.tsx` | Modify | Sign-out carries where to return to |
| `src/records/setup.tsx` | Modify | The blank-tag page for a signed-in outsider |
| `src/env.ts` | Modify | `AppEnv` gains the `who` variable |
| `src/signin/session.ts` | Modify | `signedIn` records the small print. New `addSession` |
| `src/pages/layout.tsx` | Modify | An empty footer on every page |
| `src/index.tsx` | Modify | Writes the small print into the footer. Mounts the demo routes |
| `public/app.css` | Modify | Styles for the footer and the large type |
| `src/demo/people.ts` | Create | The three demo people's record numbers |
| `src/demo/controls.tsx` | Create | The Demo controls page, the role buttons and the device codes |
| `src/tags/simulator.tsx` | Modify | Shares its guards, unlocks for seven days, links to Demo controls |
| `test/setup.test.ts`, `test/signin.test.ts`, `test/simulator.test.ts` | Modify | Tests for the changed behaviour |
| `test/who.test.ts`, `test/demo-controls.test.ts` | Create | Tests for the small print and for demo sign-in |
| `README.md` | Modify | How to use Demo controls |

---

### Task 1: Sign-out that leads back, and the blank-tag dead end

**Files:**
- Modify: `src/signin/routes.tsx`
- Modify: `src/records/setup.tsx`
- Test: `test/setup.test.ts`, `test/signin.test.ts`

**Interfaces:**
- Consumes: `safeNext(raw: unknown): string` and `signInLink(next: string): string` from `src/signin/routes.tsx`, both already there.
- Produces: `POST /signout` reads an optional form field `next`. With a safe path other than `/` it redirects to `/signin?next=<path>`. Otherwise it redirects to `/` as before.

- [ ] **Step 1: Write the failing tests**

In `test/setup.test.ts`, find this test and delete it:

```ts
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
```

Put these three in its place:

```ts
  it("tells a signed-in person who is not a shop member who they are, and offers another sign-in", async () => {
    const person = await addPerson();
    const browser = await signedInAs(person.id);
    const uid = await addBlankTag();
    await tap(browser, uid);
    const page = await (await browser.get(`/setup/${uid}`)).text();
    expect(page).toContain("This tag is not set up yet.");
    expect(page).toContain(`You are signed in as ${person.email}.`);
    expect(page).toContain("Only a member of a service company can set up a tag.");
    expect(page).toContain(`name="next" value="/setup/${uid}"`);
    expect(page).toContain("Sign in as someone else");
    expect(page).not.toContain("Confirm setup");
  });

  it("signs that person out and sends them to sign in, on the way back to the tag", async () => {
    const person = await addPerson();
    const browser = await signedInAs(person.id);
    const uid = await addBlankTag();
    const out = await browser.post("/signout", { next: `/setup/${uid}` });
    expect(out.status).toBe(303);
    expect(out.headers.get("location")).toBe(`/signin?next=%2Fsetup%2F${uid}`);
    expect(browser.cookies.has("sid")).toBe(false);
  });

  it("does not offer another sign-in to a tech who only needs a fresh tap", async () => {
    const { browser, uid } = await techAtBlankTag({ tapped: false });
    const page = await (await browser.get(`/setup/${uid}`)).text();
    expect(page).toContain("Tap the tag again to start.");
    expect(page).not.toContain("Sign in as someone else");
  });
```

In `test/signin.test.ts`, directly after the test named `"shows who is signed in, and signs out"`, add:

```ts
  it("returns to sign-in for the same page when signing out from a page, and ignores an outside address", async () => {
    const person = await addPerson();
    const browser = await signedInAs(person.id);
    const page = await (await browser.get("/signin?next=%2Fhome")).text();
    expect(page).toContain('name="next" value="/home"');
    const out = await browser.post("/signout", { next: "/home" });
    expect(out.headers.get("location")).toBe("/signin?next=%2Fhome");

    const again = await signedInAs(person.id);
    const outside = await again.post("/signout", { next: "//evil.example" });
    expect(outside.headers.get("location")).toBe("/");
  });
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run test/setup.test.ts test/signin.test.ts`

Expected: three tests fail. The first new setup test fails on `You are signed in as`, the second on the `location` header, and the sign-in test on `name="next" value="/home"`. The test about a tech who needs a fresh tap passes already. It guards against showing the new button to the wrong person.

- [ ] **Step 3: Make sign-out carry where to return to**

In `src/signin/routes.tsx`, in the `GET /signin` handler, replace:

```tsx
      <form method="post" action="/signout">
        <button type="submit">Sign out</button>
      </form>
```

with:

```tsx
      <form method="post" action="/signout">
        <input type="hidden" name="next" value={next} />
        <button type="submit">Sign out</button>
      </form>
```

At the end of the same file, replace:

```tsx
signinRoutes.post("/signout", async (c) => {
  await endSession(c);
  return c.redirect("/", 303);
});
```

with:

```tsx
signinRoutes.post("/signout", async (c) => {
  const next = safeNext((await c.req.parseBody()).next);
  await endSession(c);
  // Signing out from a page leads to sign-in for that same page, so a wrong address is one step to put right.
  return c.redirect(next === "/" ? "/" : signInLink(next), 303);
});
```

- [ ] **Step 4: Give the blank-tag page a way out**

In `src/records/setup.tsx`, replace the whole `NotSetUp` function with:

```tsx
function NotSetUp(props: { uid: string; access: Access; me: SignedIn | null }) {
  const here = `/setup/${props.uid}`;
  // Signed in, but not as a member of any service company. Without this the page is a dead end.
  const outsider = props.access.view === "not_set_up" ? props.me : null;
  return (
    <Layout title="Tag not set up yet">
      <h1>This tag is not set up yet.</h1>
      {props.access.view === "setup_needs_tap" ? <p>Setting it up needs a fresh tap. Tap the tag again to start.</p> : null}
      {props.me ? null : (
        <p>
          <a class="button" href={signInLink(here)}>
            Sign in
          </a>
        </p>
      )}
      {outsider ? <p>You are signed in as {outsider.email}. Only a member of a service company can set up a tag.</p> : null}
      {outsider ? (
        <form method="post" action="/signout">
          <input type="hidden" name="next" value={here} />
          <button type="submit">Sign in as someone else</button>
        </form>
      ) : null}
    </Layout>
  );
}
```

- [ ] **Step 5: Run the tests to see them pass**

Run: `npx vitest run test/setup.test.ts test/signin.test.ts`
Expected: every test in both files passes.

Run: `npm test && npm run typecheck`
Expected: 316 tests pass in 28 files. The type check prints nothing.

- [ ] **Step 6: Commit**

```bash
git add src/signin/routes.tsx src/records/setup.tsx test/setup.test.ts test/signin.test.ts
git commit -m "Give the blank-tag page a way out, and make sign-out lead back to the page"
```

---

### Task 2: Small print that says who is signed in

**Files:**
- Modify: `src/env.ts`
- Modify: `src/signin/session.ts`
- Modify: `src/pages/layout.tsx`
- Modify: `src/index.tsx`
- Modify: `public/app.css`
- Test: `test/who.test.ts` (new)

**Interfaces:**
- Consumes: `signedIn(c)` from `src/signin/session.ts`, which every page that depends on the viewer already calls.
- Produces: `AppEnv` has `Variables: { who?: string }`. `signedIn(c)` sets `who` when someone is signed in. `roleLine(role: string | null, providerName: string | null): string` is exported from `src/signin/session.ts`. Every page ends with `<footer class="who"></footer>`, filled with the small print when `who` is set. The type `SignedIn` does not change.

- [ ] **Step 1: Write the failing tests**

Create `test/who.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { Browser, signedInAs } from "./browser";
import { addPerson, addProvider } from "./seed";

/** What the footer of this page says. An empty string when it says nothing, undefined when there is no footer. */
const smallPrint = async (browser: Browser, path: string) =>
  (await (await browser.get(path)).text()).match(/<footer class="who">(.*?)<\/footer>/)?.[1];

describe("the small print that says who is signed in (demo spec section 18)", () => {
  it("names a tech and their shop, with the shop's name escaped", async () => {
    const providerId = await addProvider("Demo Heating & Air");
    const tech = await addPerson({ id: providerId, role: "tech" });
    expect(await smallPrint(await signedInAs(tech.id), "/signin")).toBe("Tech, Demo Heating &amp; Air");
  });

  it("calls the shop's owner the office", async () => {
    const providerId = await addProvider("Oak Street Heating");
    const owner = await addPerson({ id: providerId, role: "owner" });
    expect(await smallPrint(await signedInAs(owner.id), "/signin")).toBe("Office, Oak Street Heating");
  });

  it("calls anyone who is not a shop member a homeowner, on each page that knows who they are", async () => {
    const person = await addPerson();
    const browser = await signedInAs(person.id);
    expect(await smallPrint(browser, "/signin")).toBe("Homeowner");
    expect(await smallPrint(browser, "/home")).toBe("Homeowner");
  });

  it("says nothing to a visitor who is not signed in", async () => {
    expect(await smallPrint(new Browser(), "/")).toBe("");
  });
});
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run test/who.test.ts`
Expected: all four fail, because no page has the footer yet and `smallPrint` returns `undefined`.

- [ ] **Step 3: Add the `who` variable**

In `src/env.ts`, replace:

```ts
export type AppEnv = { Bindings: Bindings };
```

with:

```ts
export type AppEnv = {
  Bindings: Bindings;
  /** who is the small print for a signed-in page. signedIn() sets it, and index.tsx writes it into the page. */
  Variables: { who?: string };
};
```

- [ ] **Step 4: Have `signedIn` record the small print**

In `src/signin/session.ts`, add this directly above `signedIn`:

```ts
/** The small print on every signed-in page (demo spec section 18), so one glance says whose device this is. */
export function roleLine(role: string | null, providerName: string | null): string {
  if (!role) return "Homeowner";
  return `${role === "tech" ? "Tech" : "Office"}, ${providerName}`;
}
```

Then replace the whole `signedIn` function with:

```ts
/** The signed-in person for this request, or null. Renews the 90 days at most once a day, so most requests write nothing. */
export async function signedIn(c: Context<AppEnv>): Promise<SignedIn | null> {
  const token = getCookie(c, COOKIE);
  if (!token) return null;
  const hash = await sha256Hex(token);
  const now = Date.now();

  const row = await c.env.DB.prepare(
    `SELECT p.id AS personId, p.email, p.name, m.provider_id AS providerId, s.last_seen_at,
            m.role, pr.name AS providerName
     FROM sessions s
     JOIN people p ON p.id = s.person_id
     LEFT JOIN provider_members m ON m.person_id = p.id
     LEFT JOIN providers pr ON pr.id = m.provider_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
  )
    .bind(hash, now)
    .first<SignedIn & { last_seen_at: number; role: string | null; providerName: string | null }>();
  if (!row) return null;

  if (now - row.last_seen_at > DAY) {
    await c.env.DB.prepare("UPDATE sessions SET last_seen_at = ?, expires_at = ? WHERE token_hash = ?")
      .bind(now, now + SESSION_DAYS * DAY, hash)
      .run();
    setAppCookie(c, COOKIE, token, SESSION_DAYS * 86_400);
  }
  const { last_seen_at: _, role, providerName, ...person } = row;
  c.set("who", roleLine(role, providerName));
  return person;
}
```

- [ ] **Step 5: Give every page the footer**

In `src/pages/layout.tsx`, replace:

```ts
  <body>
    <main>${props.children}</main>
  </body>
```

with:

```ts
  <body>
    <main>${props.children}</main>
    <footer class="who"></footer>
  </body>
```

- [ ] **Step 6: Write the small print into the footer**

In `src/index.tsx`, directly after this block:

```ts
// Every page is personal or short lived, so nothing is cached.
app.use(async (c, next) => {
  await next();
  c.header("Cache-Control", "no-store");
  // Nothing here belongs in a search engine: pages are personal, and the demo shows sample data.
  c.header("X-Robots-Tag", "noindex");
});
```

add:

```ts
// A page that looked up who is signed in says so in small print (demo spec section 18), such as
// "Tech, Air Concepts". signedIn() leaves the words in the request's "who" variable.
app.use(async (c, next) => {
  await next();
  const who = c.get("who");
  if (!who || !c.res.headers.get("content-type")?.includes("text/html")) return;
  // setInnerContent treats its argument as text, so a shop's name cannot add markup to the page.
  c.res = new HTMLRewriter().on("footer.who", { element: (footer) => void footer.setInnerContent(who) }).transform(c.res);
});
```

- [ ] **Step 7: Style the footer**

At the end of `public/app.css`, add:

```css
.who { max-width: 34rem; margin: 0 auto; padding: 0 1.25rem 1.25rem; font-size: 0.85rem; opacity: 0.7; }
.who:empty { display: none; }
```

- [ ] **Step 8: Run the tests to see them pass**

Run: `npx vitest run test/who.test.ts`
Expected: all four pass.

Run: `npm test && npm run typecheck`
Expected: 320 tests pass in 29 files. The type check prints nothing.

- [ ] **Step 9: Commit**

```bash
git add src/env.ts src/signin/session.ts src/pages/layout.tsx src/index.tsx public/app.css test/who.test.ts
git commit -m "Say who is signed in, in small print on every signed-in page"
```

---

### Task 3: Demo sign-in with one press

**Files:**
- Create: `src/demo/people.ts`
- Create: `src/demo/controls.tsx`
- Modify: `src/tags/simulator.tsx`
- Modify: `src/signin/session.ts`
- Modify: `src/index.tsx`
- Modify: `public/app.css`
- Test: `test/demo-controls.test.ts` (new), `test/simulator.test.ts`

**Interfaces:**
- Consumes: `createSession(db, personId): Promise<string>` and `signedIn(c)` from `src/signin/session.ts`. `Layout` from `src/pages/layout.tsx`.
- Produces:
  - `DEMO_PEOPLE` in `src/demo/people.ts`: `{ tech, homeowner, office }`, each `{ label: string; personId: string }`. `type DemoRole = "tech" | "homeowner" | "office"`. `isDemoRole(value: string): value is DemoRole`.
  - `addSession(c: Context<AppEnv>, personId: string): Promise<void>` in `src/signin/session.ts`.
  - Exported from `src/tags/simulator.tsx`: `onlyInTestEnv`, `isUnlocked(c): Promise<boolean>`, `forbidden(c)`, `UnlockPage`.
  - `demoRoutes` in `src/demo/controls.tsx`, with `GET /sim/roles` and `POST /sim/roles/:role`.

- [ ] **Step 1: Write the failing tests**

Create `test/demo-controls.test.ts`:

```ts
import { env } from "cloudflare:workers";
import { beforeAll, describe, expect, it } from "vitest";
import app from "../src/index";
import { DEMO_PEOPLE } from "../src/demo/people";
import { Browser } from "./browser";
import { addProvider } from "./seed";

/** A browser that has typed the admin token. */
async function unlocked(): Promise<Browser> {
  const browser = new Browser();
  const res = await browser.post("/sim/unlock", { token: "test-admin-token" });
  expect(res.status).toBe(303);
  return browser;
}

const formPost = (origin: string, cookie?: string): RequestInit => ({
  method: "POST",
  body: new URLSearchParams({}),
  headers: { origin, "content-type": "application/x-www-form-urlencoded", ...(cookie ? { cookie } : {}) },
});

/** Every environment that is not local or demo. */
const NOT_TEST = [{ ...env, ENV: "production" }, { ...env, ENV: "prod" }, { ...env, ENV: undefined }] as unknown as (typeof env)[];

const sessionsOf = async (personId: string) =>
  (await env.DB.prepare("SELECT count(*) AS n FROM sessions WHERE person_id = ?").bind(personId).first<{ n: number }>())!.n;

beforeAll(async () => {
  // The tech and the homeowner are loaded. The office is left out, to show what a missing person looks like.
  const providerId = await addProvider("Demo Heating & Air");
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO people (id, email, name, created_at) VALUES (?, 'demo-tech@example.com', 'Demo tech', ?)").bind(
      DEMO_PEOPLE.tech.personId,
      now,
    ),
    env.DB.prepare("INSERT INTO people (id, email, name, created_at) VALUES (?, 'demo-home@example.com', 'Demo homeowner', ?)").bind(
      DEMO_PEOPLE.homeowner.personId,
      now,
    ),
    env.DB.prepare("INSERT INTO provider_members (provider_id, person_id, role, created_at) VALUES (?, ?, 'tech', ?)").bind(
      providerId,
      DEMO_PEOPLE.tech.personId,
      now,
    ),
  ]);
});

describe("demo sign-in (demo spec section 18)", () => {
  it("does not exist in production, even for a browser that holds the admin unlock", async () => {
    const admin = `admin=${(await unlocked()).cookies.get("admin")}`;
    for (const bad of NOT_TEST) {
      expect((await app.request("https://example.com/sim/roles", { headers: { cookie: admin } }, bad)).status).toBe(404);
      const press = await app.request("https://example.com/sim/roles/tech", formPost("https://example.com", admin), bad);
      expect(press.status).toBe(404);
      expect(press.headers.get("set-cookie")).toBeNull();
    }
  });

  it("asks for the admin token before showing anything, and refuses a press without it", async () => {
    const browser = new Browser();
    const page = await (await browser.get("/sim/roles")).text();
    expect(page).toContain("Admin token");
    expect(page).not.toContain("Demo controls");
    const res = await browser.post("/sim/roles/tech", {});
    expect(res.status).toBe(403);
    expect(browser.cookies.has("sid")).toBe(false);
  });

  it("signs this browser in as the tech with one press, and says so in large type", async () => {
    const browser = await unlocked();
    expect(await (await browser.get("/sim")).text()).toContain('href="/sim/roles"');

    const res = await browser.post("/sim/roles/tech", {});
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/sim/roles");

    const page = await (await browser.get("/sim/roles")).text();
    expect(page).toContain("This device is the <strong>Tech</strong>.");
    expect(page).toContain('<footer class="who">Tech, Demo Heating &amp; Air</footer>');
    // The rest of the site now treats this browser as the tech.
    expect((await browser.get("/")).headers.get("location")).toBe("/provider");
  });

  it("switches the same browser to the homeowner, and leaves other devices signed in", async () => {
    const phone = await unlocked();
    const laptop = await unlocked();
    await laptop.post("/sim/roles/tech", {});
    const before = await sessionsOf(DEMO_PEOPLE.tech.personId);

    await phone.post("/sim/roles/tech", {});
    expect(await sessionsOf(DEMO_PEOPLE.tech.personId)).toBe(before + 1);

    await phone.post("/sim/roles/homeowner", {});
    // Only the phone's own earlier session is gone.
    expect(await sessionsOf(DEMO_PEOPLE.tech.personId)).toBe(before);
    expect(await (await phone.get("/sim/roles")).text()).toContain("This device is the <strong>Homeowner</strong>.");
    expect((await phone.get("/")).headers.get("location")).toBe("/home");

    expect(await (await laptop.get("/sim/roles")).text()).toContain("This device is the <strong>Tech</strong>.");
  });

  it("refuses a role that is not one of the three, and a person who is not in this database", async () => {
    const browser = await unlocked();
    for (const role of ["admin", "constructor", "__proto__", "office"]) {
      expect((await browser.post(`/sim/roles/${role}`, {})).status).toBe(404);
    }
    expect(browser.cookies.has("sid")).toBe(false);
    const page = await (await browser.get("/sim/roles")).text();
    expect(page).toContain("This device is not signed in as a demo person.");
    expect(page).toContain("is not in this database yet");
  });
});
```

In `test/simulator.test.ts`, inside `describe("the /sim pages", ...)`, directly after the test named `"rejects a wrong admin token"`, add:

```ts
  it("keeps a browser unlocked for seven days", async () => {
    const res = await app.request(`${BASE}/sim/unlock`, form({ token: "test-admin-token" }), env);
    expect(res.headers.get("set-cookie")).toMatch(/admin=[0-9A-Fa-f]{64}; Max-Age=604800; Path=\/sim; HttpOnly; SameSite=Lax/);
  });
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run test/demo-controls.test.ts test/simulator.test.ts`
Expected: `test/demo-controls.test.ts` fails to load, because `../src/demo/people` does not exist. In `test/simulator.test.ts` the seven-day test fails on `Max-Age=43200`.

- [ ] **Step 3: Name the three demo people**

Create `src/demo/people.ts`:

```ts
// The demo's three people (demo spec section 18). Their record numbers are fixed, like
// DEMO_PROVIDER_ID in scripts/seed-sql.ts, so "Tech" always means the same record. They are the
// three people in the demo database on 2026-12-05. Their addresses live only in that database.

export const DEMO_PEOPLE = {
  tech: { label: "Tech", personId: "5208668a-fce3-4be7-81cf-22bf0802428f" },
  homeowner: { label: "Homeowner", personId: "73ddb2ce-6d11-4835-8200-cc79e7144a43" },
  office: { label: "Office", personId: "7b3950b3-da20-4388-af3c-4a106db3f9f1" },
} as const;

export type DemoRole = keyof typeof DEMO_PEOPLE;

/** True only for the three names above. An inherited name such as "constructor" is not one of them. */
export function isDemoRole(value: string): value is DemoRole {
  return Object.hasOwn(DEMO_PEOPLE, value);
}
```

- [ ] **Step 4: Add a sign-in that leaves other devices alone**

In `src/signin/session.ts`, directly after the `startSession` function, add:

```ts
/**
 * Signs this browser in and leaves the person's other sessions alone. Only demo sign-in uses it
 * (demo spec section 18), so switching the phone's role never signs the laptop out.
 */
export async function addSession(c: Context<AppEnv>, personId: string): Promise<void> {
  const previous = getCookie(c, COOKIE);
  if (previous) await c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256Hex(previous)).run();
  setAppCookie(c, COOKIE, await createSession(c.env.DB, personId), SESSION_DAYS * 86_400);
}
```

- [ ] **Step 5: Share the simulator's guards and unlock for seven days**

In `src/tags/simulator.tsx`:

Change `async function isUnlocked(` to `export async function isUnlocked(`.

Change `function UnlockPage(` to `export function UnlockPage(`.

Change `function forbidden(` to `export function forbidden(`.

Change `const onlyInTestEnv = async (` to `export const onlyInTestEnv = async (`.

Directly above `export const simRoutes = new Hono<AppEnv>();`, add:

```ts
// Seven days, so a device unlocked the night before a demo is still unlocked at the meeting.
const UNLOCK_SECONDS = 7 * 24 * 60 * 60;

/** Marks this browser as unlocked. The caller has already checked the admin token or a one-time device code. */
async function unlockThisBrowser(c: Context<AppEnv>): Promise<void> {
  setAppCookie(c, ADMIN_COOKIE, (await adminCookieValue(c.env))!, UNLOCK_SECONDS, "/sim");
}
```

In the `POST /sim/unlock` handler, replace:

```ts
  setAppCookie(c, ADMIN_COOKIE, (await adminCookieValue(c.env))!, 12 * 60 * 60, "/sim");
```

with:

```ts
  await unlockThisBrowser(c);
```

In the `GET /sim` handler, replace:

```tsx
      <p>Each row is a simulated chip. "Tap" makes the next signed link, as a real chip would.</p>
```

with:

```tsx
      <p>
        <a class="button" href="/sim/roles">
          Demo controls
        </a>
      </p>
      <p>Each row is a simulated chip. "Tap" makes the next signed link, as a real chip would.</p>
```

- [ ] **Step 6: Build the Demo controls page**

Create `src/demo/controls.tsx`:

```tsx
// Demo controls (demo spec section 18): one press signs this browser in as one of the demo's three
// people. The page lives beside the tag simulator, behind the same admin token, and like the
// simulator it never exists in production.

import { Hono } from "hono";
import type { AppEnv } from "../env";
import { Layout } from "../pages/layout";
import { addSession, signedIn } from "../signin/session";
import { forbidden, isUnlocked, onlyInTestEnv, UnlockPage } from "../tags/simulator";
import { DEMO_PEOPLE, isDemoRole, type DemoRole } from "./people";

export const demoRoutes = new Hono<AppEnv>();

// The simulator's own guard already covers /sim/*. It is repeated here so these routes stay out of
// production even if they are ever mounted without the simulator.
demoRoutes.use("/sim/*", onlyInTestEnv);

const ROLES = Object.keys(DEMO_PEOPLE) as DemoRole[];

demoRoutes.get("/sim/roles", async (c) => {
  if (!(await isUnlocked(c))) return c.html(<UnlockPage />);

  const me = await signedIn(c);
  const now = ROLES.find((role) => DEMO_PEOPLE[role].personId === me?.personId);
  const { results } = await c.env.DB.prepare("SELECT id FROM people WHERE id IN (?, ?, ?)")
    .bind(...ROLES.map((role) => DEMO_PEOPLE[role].personId))
    .all<{ id: string }>();
  const loaded = new Set(results.map((row) => row.id));
  const button = (role: DemoRole) => (
    <form method="post" action={`/sim/roles/${role}`}>
      <button type="submit" disabled={!loaded.has(DEMO_PEOPLE[role].personId)}>
        {DEMO_PEOPLE[role].label}
      </button>
    </form>
  );

  return c.html(
    <Layout title="Demo controls">
      <h1>Demo controls</h1>
      {now ? (
        <p class="now">
          This device is the <strong>{DEMO_PEOPLE[now].label}</strong>.
        </p>
      ) : (
        <p class="now">This device is not signed in as a demo person.</p>
      )}
      <p>Press one to sign this device in. Nothing is typed, and no other device is signed out.</p>
      <div class="actions">
        {button("tech")}
        {button("homeowner")}
      </div>
      <h2>For the laptop</h2>
      {button("office")}
      {loaded.size < ROLES.length ? <p class="warn">A greyed-out person is not in this database yet.</p> : null}
      <p>
        <a href="/sim">Tag simulator</a>
      </p>
    </Layout>,
  );
});

demoRoutes.post("/sim/roles/:role", async (c) => {
  if (!(await isUnlocked(c))) return forbidden(c);
  const role = c.req.param("role");
  if (!isDemoRole(role)) return c.notFound();

  const { personId } = DEMO_PEOPLE[role];
  const person = await c.env.DB.prepare("SELECT id FROM people WHERE id = ?").bind(personId).first();
  if (!person) return c.notFound();

  await addSession(c, personId);
  console.log(JSON.stringify({ event: "demo_sign_in", role }));
  return c.redirect("/sim/roles", 303);
});
```

- [ ] **Step 7: Mount the routes and style the large type**

In `src/index.tsx`, add this import after the line that imports `worksForProvider`:

```ts
import { demoRoutes } from "./demo/controls";
```

and add this line directly after `app.route("/", simRoutes);`:

```ts
app.route("/", demoRoutes);
```

At the end of `public/app.css`, add:

```css
.now { font-size: 1.5rem; line-height: 1.3; }
```

- [ ] **Step 8: Run the tests to see them pass**

Run: `npx vitest run test/demo-controls.test.ts test/simulator.test.ts`
Expected: every test in both files passes.

Run: `npm test && npm run typecheck`
Expected: 326 tests pass in 30 files. The type check prints nothing.

- [ ] **Step 9: Commit**

```bash
git add src/demo src/tags/simulator.tsx src/signin/session.ts src/index.tsx public/app.css test/demo-controls.test.ts test/simulator.test.ts
git commit -m "Add demo sign-in: one press signs a device in as the Tech, Homeowner or Office"
```

---

### Task 4: Unlock a second device with a one-time code

**Files:**
- Modify: `src/demo/controls.tsx`
- Modify: `src/tags/simulator.tsx`
- Test: `test/demo-controls.test.ts`

**Interfaces:**
- Consumes: from Task 3, `demoRoutes`, `isUnlocked`, `forbidden`. From `src/bytes.ts`, `randomToken(): string` (64 hex characters) and `sha256Hex(text: string): Promise<string>`. From `src/pages/layout.tsx`, `Stopped`. The existing table `login_codes (id, email, code_hash, created_at, expires_at, attempts, used_at)`.
- Produces: exported from `src/tags/simulator.tsx`, `adminCookieValue(env: Bindings): Promise<string | null>` and `unlockThisBrowser(c): Promise<void>`. New routes `POST /sim/devices`, `GET /sim/join/:token` and `POST /sim/join/:token`.

- [ ] **Step 1: Write the failing tests**

At the end of `test/demo-controls.test.ts`, add:

```ts
describe("unlocking another device with a one-time code (demo spec section 18)", () => {
  /** Makes a code on an unlocked browser and returns the path its QR code holds. */
  async function newCodePath(): Promise<string> {
    const laptop = await unlocked();
    const res = await laptop.post("/sim/devices", {});
    expect(res.status).toBe(200);
    const page = await res.text();
    expect(page).toContain("<svg");
    return page.match(/http:\/\/localhost(\/sim\/join\/[0-9A-F]{64})/)![1];
  }

  it("refuses to make a code on a browser that is not unlocked", async () => {
    const res = await new Browser().post("/sim/devices", {});
    expect(res.status).toBe(403);
    expect(await res.text()).not.toContain("/sim/join/");
  });

  it("unlocks a phone that opens the link and presses the button, for seven days", async () => {
    const path = await newCodePath();
    const phone = new Browser();

    // Looking at the page does not use the code up, however often.
    for (let look = 0; look < 2; look++) {
      const ask = await phone.get(path);
      expect(ask.status).toBe(200);
      expect(await ask.text()).toContain("Unlock this device");
      expect(phone.cookies.has("admin")).toBe(false);
    }

    const res = await phone.post(path, {});
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/sim/roles");
    expect(res.headers.get("set-cookie")).toMatch(/admin=[0-9A-Fa-f]{64}; Max-Age=604800; Path=\/sim; HttpOnly; SameSite=Lax/);
    expect(await (await phone.get("/sim/roles")).text()).toContain("Demo controls");
    expect((await phone.post("/sim/roles/tech", {})).status).toBe(303);
  });

  it("works once", async () => {
    const path = await newCodePath();
    expect((await new Browser().post(path, {})).status).toBe(303);

    const second = new Browser();
    const res = await second.post(path, {});
    expect(res.status).toBe(410);
    expect(await res.text()).toContain("This code no longer works");
    expect(second.cookies.has("admin")).toBe(false);
    expect((await second.get(path)).status).toBe(410);
  });

  it("stops working after five minutes", async () => {
    const path = await newCodePath();
    await env.DB.prepare("UPDATE login_codes SET expires_at = ? WHERE email = 'demo-device'").bind(Date.now() - 1).run();
    const phone = new Browser();
    expect((await phone.get(path)).status).toBe(410);
    expect((await phone.post(path, {})).status).toBe(410);
    expect(phone.cookies.has("admin")).toBe(false);
  });

  it("stops working when the admin token is replaced", async () => {
    const path = await newCodePath();
    const phone = new Browser({ ...env, ADMIN_TOKEN: "a-new-token" });
    expect((await phone.post(path, {})).status).toBe(410);
    expect(phone.cookies.has("admin")).toBe(false);
  });

  it("refuses a made-up code", async () => {
    const phone = new Browser();
    expect((await phone.post(`/sim/join/${"0".repeat(64)}`, {})).status).toBe(410);
    expect(phone.cookies.has("admin")).toBe(false);
  });

  it("does not exist in production", async () => {
    const path = await newCodePath();
    const admin = `admin=${(await unlocked()).cookies.get("admin")}`;
    for (const bad of NOT_TEST) {
      expect((await app.request(`https://example.com${path}`, {}, bad)).status).toBe(404);
      const join = await app.request(`https://example.com${path}`, formPost("https://example.com"), bad);
      expect(join.status).toBe(404);
      expect(join.headers.get("set-cookie")).toBeNull();
      expect((await app.request("https://example.com/sim/devices", formPost("https://example.com", admin), bad)).status).toBe(404);
    }
  });
});
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run test/demo-controls.test.ts`
Expected: the five tests from Task 3 pass. All seven new tests fail, because `/sim/devices` and `/sim/join/...` do not exist yet and answer 404. That includes the production test, which first makes a real code in the test environment.

- [ ] **Step 3: Share the unlock with the demo routes**

In `src/tags/simulator.tsx`:

Change `async function adminCookieValue(` to `export async function adminCookieValue(`.

Change `async function unlockThisBrowser(` to `export async function unlockThisBrowser(`.

- [ ] **Step 4: Add the device codes**

In `src/demo/controls.tsx`, replace the import block at the top of the file with:

```tsx
import { Hono } from "hono";
import { raw } from "hono/html";
import { renderSVG } from "uqr";
import { randomToken, sha256Hex } from "../bytes";
import type { AppEnv, Bindings } from "../env";
import { Layout, Stopped } from "../pages/layout";
import { addSession, signedIn } from "../signin/session";
import { adminCookieValue, forbidden, isUnlocked, onlyInTestEnv, UnlockPage, unlockThisBrowser } from "../tags/simulator";
import { DEMO_PEOPLE, isDemoRole, type DemoRole } from "./people";
```

In the `GET /sim/roles` page, replace:

```tsx
      <p>
        <a href="/sim">Tag simulator</a>
      </p>
```

with:

```tsx
      <h2>Another device</h2>
      <form method="post" action="/sim/devices">
        <button type="submit">Show a code for a phone</button>
      </form>
      <p>
        <a href="/sim">Tag simulator</a>
      </p>
```

At the end of the file, add:

```tsx
// A one-time code that unlocks demo controls on another device, shown as a QR code.
// ponytail: the codes share the login_codes table, under a name no email address can have, so there
// is no database change. Give them their own table if they are ever needed outside the demo.
const DEVICE_CODE = "demo-device";
const DEVICE_CODE_MINUTES = 5;

/** Tied to the admin token in use, so replacing the token also ends any code still on a screen. */
const deviceCodeHash = async (env: Bindings, token: string) => sha256Hex(`${token}:${await adminCookieValue(env)}`);

function DeadCode() {
  return (
    <Stopped title="This code no longer works">
      <p>Each code works once, within five minutes. Make a new one from demo controls on a device that is already unlocked.</p>
    </Stopped>
  );
}

demoRoutes.post("/sim/devices", async (c) => {
  if (!(await isUnlocked(c))) return forbidden(c);

  const token = randomToken();
  const now = Date.now();
  await c.env.DB.batch([
    // Old codes can never work again, so each new one clears them out.
    c.env.DB.prepare("DELETE FROM login_codes WHERE email = ? AND expires_at <= ?").bind(DEVICE_CODE, now),
    c.env.DB.prepare("INSERT INTO login_codes (id, email, code_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)").bind(
      crypto.randomUUID(),
      DEVICE_CODE,
      await deviceCodeHash(c.env, token),
      now,
      now + DEVICE_CODE_MINUTES * 60_000,
    ),
  ]);
  const link = `${new URL(c.req.url).origin}/sim/join/${token}`;

  return c.html(
    <Layout title="Code for another device">
      <h1>Code for another device</h1>
      <p>Scan this with the phone's camera and open the link. It unlocks demo controls on that phone.</p>
      <p>It works once, within {DEVICE_CODE_MINUTES} minutes. After that, or for another device, make a new one.</p>
      <div class="qr">{raw(renderSVG(link, { ecc: "M", border: 2 }))}</div>
      <p class="link">{link}</p>
      <p>
        <a href="/sim/roles">Back to demo controls</a>
      </p>
    </Layout>,
  );
});

// Opening the link only shows a button. A camera app or a message preview that fetches the link
// cannot use the code up.
demoRoutes.get("/sim/join/:token", async (c) => {
  const token = c.req.param("token");
  const live = await c.env.DB.prepare(
    "SELECT 1 FROM login_codes WHERE email = ? AND code_hash = ? AND used_at IS NULL AND expires_at > ?",
  )
    .bind(DEVICE_CODE, await deviceCodeHash(c.env, token), Date.now())
    .first();
  if (!live) return c.html(<DeadCode />, 410);

  return c.html(
    <Layout title="Use this device for the demo">
      <h1>Use this device for the demo?</h1>
      <p>This unlocks demo controls on this device for seven days.</p>
      <form method="post" action={`/sim/join/${token}`}>
        <button type="submit">Unlock this device</button>
      </form>
    </Layout>,
  );
});

demoRoutes.post("/sim/join/:token", async (c) => {
  const now = Date.now();
  // One statement marks the code used and says whether it was still good, so two devices cannot both use it.
  const used = await c.env.DB.prepare(
    "UPDATE login_codes SET used_at = ?1 WHERE email = ?2 AND code_hash = ?3 AND used_at IS NULL AND expires_at > ?1 RETURNING id",
  )
    .bind(now, DEVICE_CODE, await deviceCodeHash(c.env, c.req.param("token")))
    .first();
  if (!used) return c.html(<DeadCode />, 410);

  await unlockThisBrowser(c);
  console.log(JSON.stringify({ event: "demo_device_unlocked" }));
  return c.redirect("/sim/roles", 303);
});
```

- [ ] **Step 5: Run the tests to see them pass**

Run: `npx vitest run test/demo-controls.test.ts`
Expected: all twelve tests pass.

Run: `npm test && npm run typecheck`
Expected: 333 tests pass in 30 files. The type check prints nothing.

- [ ] **Step 6: Commit**

```bash
git add src/demo/controls.tsx src/tags/simulator.tsx test/demo-controls.test.ts
git commit -m "Unlock demo controls on a second device with a one-time QR code"
```

---

### Task 5: Put it on the demo, check it with the founder, and record it

Run from the main conversation. Each outward step waits for the founder's yes at the time.

**Files:**
- Modify: `README.md`

- [x] **Step 1: Final checks on the branch**

Run: `npm test && npm run typecheck`
Expected: 333 tests pass in 30 files. The type check prints nothing.

Run the final review of the whole branch on Fable, with security first: the production guard on every new route, the admin unlock, the one-time code, the sign-out redirect, and the text written into the footer. Fix what it finds before going on.

- [x] **Step 2: Deploy, with the founder's yes**

Ask: "Deploy demo sign-in to the demo site?" On yes, run:

```bash
npm run deploy:demo
```

Expected: a line starting "Deployed tap-demo", and a version id. Note the id here.

- [x] **Step 3: Check the live site as a stranger**

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://demo.trybrownie.com/sim/roles
curl -s https://demo.trybrownie.com/sim/roles | grep -c "Admin token"
curl -s -o /dev/null -w "%{http_code}\n" https://demo.trybrownie.com/sim/join/0000000000000000000000000000000000000000000000000000000000000000
curl -s https://demo.trybrownie.com/ | grep -c '<footer class="who"></footer>'
```

Expected: `200`, `1`, `410`, `1`. A stranger sees the unlock form and nothing else, a made-up code is refused, and the footer is empty for someone who is not signed in.

- [x] **Step 4: The founder's check, about five minutes**

Give the founder these steps and wait for the answers.

1. On the laptop, open `https://demo.trybrownie.com/sim`. Unlock it with the admin token from your password manager if it asks.
2. Press **Demo controls**, then **Office**. The page should say "This device is the Office."
3. Press **Show a code for a phone**. Scan it with the phone's camera, open the link, and press **Unlock this device**.
4. On the phone, press **Tech**. The page should say "This device is the Tech."
5. On the phone, press **Tag simulator**, then **New blank tag**, **Tap**, and **Open tap link**. You should land on "Set up this tag". The bottom of the page should say "Tech, Demo Heating & Air".
6. Do not confirm the setup. Go back to Demo controls on the phone and press **Homeowner**. In the Tag simulator, press **Tap** on the same tag and **Open tap link**. You should read "This tag is not set up yet.", the address you are signed in as, and a "Sign in as someone else" button. Do not press it. The bottom of the page should say "Homeowner".
7. On the laptop, reload. It should still be the Office.

Wanted back: did each step show what it should, and anything that looked wrong.

- [x] **Step 5: Describe Demo controls in the README**

In `README.md`, in the section "The deployed demo", directly after the line that starts `- Photos are stored in the R2 bucket`, add:

```markdown
- Demo controls: add `/sim/roles` to the address. One press signs this device in as the Tech, the Homeowner or the Office, and no other device is signed out. "Show a code for a phone" unlocks a second device by QR code. Like the simulator, this exists only on this computer and on the demo.
```

- [x] **Step 6: Record the result in this plan and commit**

Under this task, add a short "Done on the demo" note: the date, the deployed version id, and what the founder's check found. Change the status table at the top to "Built and on the demo". Then:

```bash
git add README.md docs/superpowers/plans/2026-12-06-demo-sign-in.md
git commit -m "Record demo sign-in on the demo, and describe Demo controls in the README"
```

**Done on the demo (2026-12-06).**

- Deployed with the founder's yes from commit `5ffd4f9`. Version id `456f17ba-6fee-4297-9e63-526b33b5b7ac`. The version before it, to roll back to, is `814e007f-d136-4070-b259-f2824e4f27fb`.
- The live checks in step 3 gave `200`, `1`, `410`, `1`. Pressing a role or making a code without the unlock answers 403, and so does a press from another site.
- The founder ran the check in step 4 on the laptop and the iPhone the same day. Every step showed what it should.
- The suite at the deployed commit: 336 tests in 30 files, and a clean type check.

**What the final review found (Fable, 2026-12-06).** Nothing Critical. It judged the branch ready for the demo, and ready to merge after two small fixes, both made:

- The spec said that replacing the admin token "locks every device again". It locks Demo controls and kills unused codes, but it does not end a session a demo button already made. The spec line is corrected, the README says so, and the night-before checklist gains a sign-out step (see the notes under Finishing). Commit `4382735`.
- No test proved that writing the small print into a page keeps the security headers and the sign-in cookie. Two tests now do, one of them with a shop name that tries to break out of the footer. Commit `5ffd4f9`.

**Hardening fix made without asking, under the founder's standing rule.** Making a new device code now cancels every earlier one, so at most one is alive. Before, an earlier code stayed usable until its five minutes ran out. One clause removed in `src/demo/controls.tsx`, with a test. Commit `5ffd4f9`.

**Left as they are, with the review's agreement.** The small print appears only on pages that look up who is signed in, so "Page not found", the error page and the simulator's own pages show none. The phone gets the whole Demo controls page, not only two buttons; the look and feel pass decides what the phone shows. The admin unlock is the same value on every device, so one device cannot be locked alone; replacing the token locks them all. The code's link appears in the request log, where it is useless after one use or five minutes.

## Finishing

- Plan 1 (`homeowner-side`) is merged into `main` first, with the founder's yes, once its phone check is recorded. Then `demo-sign-in` is merged, with the founder's yes. Pushing to GitHub needs its own yes.
- The final report lists what works on the demo, what the founder's check found, and every hardening fix made after a review.
- Notes for the next plan of the demo:
  - The reset command must keep these three people and their sessions, give them names that suit Air Concepts, and make the Homeowner the owner of the first home.
  - The night-before checklist gains, in this order: replace the admin token, sign the three demo people out everywhere, unlock the laptop, scan the phone, press each role once and read the small print. Replacing the token locks Demo controls and kills unused codes, but it does not end a session a demo button already made. The sign-out step is one command on the demo database that deletes the sessions of the three people in `src/demo/people.ts`. The next plan writes that command out, or folds it into the reset command.
  - The same checklist says: make the phone's code where no one else can see the laptop screen, generate the new admin token the way the README describes (long and random), and replace the token and sign the demo people out once more after the meeting.
  - One address on demo day. The demo answers at `demo.trybrownie.com` and at its workers.dev address, and a device signed in on one is a stranger on the other. The sticker link, the printed QR labels and every step of the checklist use `demo.trybrownie.com` only.
  - For the later production environment: `ENV` in `wrangler.jsonc` defaults to `local`, the permissive value. Production must set `ENV` itself, and must have no `ADMIN_TOKEN` it does not need.
  - The look and feel pass restyles the Demo controls page and the footer with everything else.

## Spec coverage

| Section 18 says | Where |
|---|---|
| Demo sign-in: three people by role, one press, no address, code or email | Task 3 |
| No one else can be chosen | Task 3: `isDemoRole`, and the test with other names |
| Demo controls on the phone, unlocked by a QR code that works once and expires in five minutes | Task 4 |
| Two large buttons, and large type saying which role the phone has | Task 3: `.actions` and `.now` |
| No device signs another out | Task 3: `addSession`, and the phone and laptop test |
| The role shows on every signed-in page | Task 2 |
| The dead end is fixed, in the real product too | Task 1 |
| An unlocked device stays unlocked for seven days | Task 3, and Task 4 for a device unlocked by code |
| Local and demo only, with a test that proves it | Tasks 3 and 4: the production tests |
| Behind the admin token | Tasks 3 and 4 |
| No database change | Task 4 uses the existing `login_codes` table |
| The night-before checklist order | Carried to the next plan, under Finishing |
| Built with the reset command's three people | Changed by decision 1: the three people already in the demo database are used, and the reset command keeps them |

Not in this plan, and why: the demo data, the reset command, the look and feel, the stickers and labels, weak signal handling, the label reader and the "Where this goes" sheet. They are the rest of the demo's second plan, which starts with mockups for the founder to approve.
