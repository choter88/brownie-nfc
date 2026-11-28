# Phase 3a: Tech Side Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On the deployed demo, a tech sets up a tag as a new install, typing a filter size that appears only for the kinds that have one, and the system page then shows when the next tune-up is due, the warranty registration deadline with a "Mark registered" button, and quick checks for when something stops working. Sign-in and photo upload are hardened before Phase 3b lets anyone receive a code.

**Architecture:** The same single TypeScript program on Cloudflare Workers, with no new pieces. One additive migration seeds kinds version 2 and adds indexes and a one-registration rule. Next due and the warranty deadline are pure functions over a system's history, never stored. The setup form hides fields a kind does not have with a stylesheet rule, so no script is added.

**Tech Stack:** TypeScript, Cloudflare Workers, Wrangler 4, Hono 4, D1, R2, Vitest 5 with `@cloudflare/vitest-plugin`, `uqr`. No new packages.

**Verified:** On 2026-11-27 a script took every code block from this file and replayed them task by task on a fresh copy of `main` outside the repository. Each task's new tests failed before its code was added, for the reasons the task states, and passed after. The full test suite and the type check passed at the end of every task, at 216, 223, 225, 228, 233 and finally 255 tests, and each commit step names every file its task changed. Task 1's lock-file fix was checked the same way: `npm ci` failed before it and succeeded after. Migration 0003 also applied through Wrangler's own migration runner, and the demo build bundled. A local server then ran the new screens in a browser. The setup form showed "Filter size" for Furnace and Heat pump and hid it for Water heater, Boiler and no choice. A new install furnace showed its next due date, install line, warranty deadline and quick checks, and "Mark registered" replaced the deadline, at phone width. Twice while the code was being drafted, a full test run stopped after 13 of 22 test files without naming any failing test. A rerun passed each time, and it did not happen again in any later run, the final replay included. If it happens during execution, run `npm test` once more before looking for a cause. Nothing from these runs is in the repository.

**Spec:** [Stage 0 demo design](../specs/2026-11-26-stage-0-demo-design.md), sections 6, 7, 8.2, 8.4 (step 5, the parts on the system page), 8.6, 11 and 13, with [the provider value changes](../specs/2026-11-26-stage-0-provider-value-changes.md) 1, 3 and 4. Where this plan and the spec disagree, the spec wins and the plan must be corrected, except for the decisions listed under "Decisions this plan makes", which the founder approves with this plan.

**Roadmap:** [Stage 0 roadmap](2026-11-26-stage-0-roadmap.md), Phase 3a. Phase 3b, the homeowner side, gets its own plan after this one is merged.

## Founder decisions (2026-11-27)

| Question | Decision |
|---|---|
| The product name and the domain | **Brownie, at brownietag.com.** The founder chose it over HomeTag, whose .com has been taken since 2004 and whose name an iPhone app for NFC tags already uses. The name becomes permanent only when Stage 1 writes the first real chip. Email will come from `mail.brownietag.com` and the demo will move to `demo.brownietag.com`, both in Phase 3b. The founder buys the domain at Cloudflare Registrar (about $11.20 a year, since Verisign raised the .com price on 2026-11-01) any time before Phase 3b starts. This plan only puts the name on the pages and on the sender's display name |
| Split Phase 3 | **Yes, by side.** 3a is the tech side: hardening, kinds version 2, the new install box, next due, warranty registration and quick checks. It needs no domain. 3b is the homeowner loop: email from the domain, handoff and invites, claim, the home page, request service, the provider page with its due list, and reminders with a stop link. Splitting this way builds no page twice: 3b's pages use what 3a adds |
| The setup form's fields | **Show only the chosen kind's fields**, with a stylesheet rule and no script. A browser without the needed CSS feature shows every field, as today, and the server keeps only the chosen kind's |

## Global Constraints

- **The founder reviews and steers and is new to git.** Explain each git command in one or two plain sentences the first time it is used in conversation with the founder.
- **No em dashes** in any text a user can see: page copy, error messages, emails, kind definitions.
- **Every message says what happened and what to do next, in plain words** (spec section 12).
- **Secrets and personal addresses never enter the conversation or the repository.** Never print, read back or commit `.dev.vars`, `TAG_MASTER_V0`, `ADMIN_TOKEN` or `RESEND_API_KEY`.
- **Frozen.** Nothing in this plan may change tag link format version 1, key derivation version 1, the signature check, or the expected values in `test/cmac.test.ts`, `test/sun.test.ts` and `test/keys.test.ts`. Never edit `migrations/0001_tags.sql` or `migrations/0002_records.sql`: both are applied to the deployed demo. A migration is never edited after it has been applied anywhere except a throwaway database.
- **No new packages.** Runtime dependencies stay `hono` and `uqr`. Adding any package needs the founder's approval.
- **Every task ends with `npm test` and `npm run typecheck` passing, then a commit.**
- **Outward-facing actions need the founder's yes at the time:** applying the migration to the demo database, deploying, and pushing to GitHub. Approval of this plan is not that yes.
- **If a tool rejects configuration given here** because its current version differs, follow the tool's error message and current documentation, make the smallest change that works, and record the change in this file in the same commit.
- **Test tag UIDs start with `FF`**, like every simulated tag. Real NXP chips start with `04`.
- **Work in a git worktree** at `.claude/worktrees/phase-3a-tech-side` on a branch named `phase-3a-tech-side`, created from `main` before Task 1, so the shared folder never switches branches. Git already ignores `.claude/worktrees/`.
- **A new worktree has no `.dev.vars` and no `node_modules`.** The tests need neither secret file. Task 1 installs the libraries.
- Code blocks below that carry `file=...` are the complete contents of that file at that point in the plan. A block marked `old=path` followed by a block marked `new=path` replaces that exact text in that file once, or every copy of it when the `old` block also says `all`.

## Model per task

The founder asked for the cheapest model that does each job well. Tasks 1 to 6 have complete code, so they go to Haiku.

| Work | Model |
|---|---|
| Tasks 1 to 6 (complete code given) | Haiku |
| Task 7 (deploy and phone check with the founder) | Sonnet, with the founder at each outward step |
| Review after each task, and any fix a review asks for | Sonnet |
| Final security review of Phase 3a | Opus |

## How this plan settles the notes carried into Phase 3

| Note in the roadmap | Settled by |
|---|---|
| Start after Phase 2 merges | **Done.** The branch starts from `main`, which holds Phase 2 |
| One additive migration | **Migration 0003 in Task 2**, additive only: kinds version 2, a rule allowing one warranty registration per system, and indexes. `places.reminders_off_at` and the `invites` table wait for Phase 3b's own migration, with the features that use them, the same rule Phase 2 followed |
| The setup form shows every kind's fields | **Task 5**, by the founder's decision: a stylesheet rule shows "Filter size" only once Furnace, Air conditioner or Heat pump is chosen |
| The demo data script (Phase 4) | **Waits for Phase 4.** This plan gives it what it needs: next due follows from a system's setup and visit times, and a new install is a flag on the setup entry. The script will write those rows with past times, so one system falls due within 60 days and one new install awaits registration |
| Log time: 44 seconds against 30 | **Timed again in Task 7** with a practised hand and dictation. Phase 4 times it once more with the AI step |
| Remove photos never attached | **Task 4.** Each upload removes photos older than a day that nothing uses, rows and files |
| Read uploads with a size cap when no size is declared | **Task 4.** Reading stops as soon as the body passes 2 MB |
| Stop a stranger from blocking someone's sign-in for 15 minutes | **Task 3.** When three codes were sent in 15 minutes, the page now shows the code form, so the owner of the address can type the newest code from their inbox. The limit that remains is stated under "Decisions this plan makes" |
| End an older session when the same person signs in again | **Task 3.** Signing in ends every older session of that person, and whatever session that browser held before |
| Indexes on `things(place_id)`, `places(owner_person_id)` and `sessions(person_id)` | **Task 2**, in migration 0003 |
| A tech who owns the home gets the owner view, which cannot log visits | **Kept as it is.** Ownership is checked first, as the spec says. A contractor's own home is not a customer's home, and the pilot measures logging on customers' systems. If a pilot provider asks, it is a one-line change in `accessFor` |
| The lock file is out of step with `package.json` | **Task 1, in its own commit.** `npm ci` fails today on `@types/node`. Refreshing the lock file fixes it, checked on a fresh copy |
| Not recorded in the iPhone check: iOS version, code fill-in, dictation | **Task 7** records all three |
| Processor time on the free plan (from Phase 2) | **Measured again in Task 7** for the pages this plan changes. The choice of plan stays with the founder, and the final re-measure before the first provider meeting stays in Phase 4 |

## Decisions this plan makes

Each of these fills a gap in the spec or departs from it slightly. The founder approves them with this plan.

1. **Quick-check wording.** The roadmap asks the founder to confirm it, and a pilot provider reviews it before the demo. It is in Task 2's migration and listed here so it can be read in one place. Every check is something a homeowner can do safely, with no tools and nothing that opens a cover or touches gas or wiring. Changing the wording later is one small migration that updates the version 2 rows. Kinds are not history, so updating them is allowed.
   - **Furnace:** "Set the thermostat to Heat and warmer than the room. If its screen is blank, put in new batteries." / "Check that the furnace power switch is on. It looks like a light switch, on or near the furnace." / "Check the furnace breaker in your breaker box. If it has tripped, switch it fully off, then on, once. If it trips again, leave it off and request service." / "Check the air filter. If you cannot see light through it, replace it."
   - **Air conditioner:** "Set the thermostat to Cool and cooler than the room. If its screen is blank, put in new batteries." / "Check the air conditioner breaker in your breaker box. If it has tripped, switch it fully off, then on, once. If it trips again, leave it off and request service." / "Check the air filter. If you cannot see light through it, replace it." / "Clear leaves, grass and anything stacked against the outdoor unit."
   - **Heat pump:** "Set the thermostat to Heat or Cool, past the room temperature. If its screen is blank, put in new batteries." / "Check the heat pump breakers in your breaker box. If one has tripped, switch it fully off, then on, once. If it trips again, leave it off and request service." / "Check the air filter. If you cannot see light through it, replace it." / "Clear leaves, snow and anything stacked against the outdoor unit. A little frost in winter is normal, and the unit clears it by itself."
   - **Water heater:** "Try another tap. If only one tap runs cold, the problem is likely that tap." / "After a lot of hot water use, such as several showers, wait an hour for the tank to heat up again." / "For an electric water heater, check its breaker in your breaker box. If it has tripped, switch it fully off, then on, once. If it trips again, leave it off and request service." / "If water is leaking from the tank, keep clear of it and request service."
   - **Boiler:** "Set the thermostat to Heat and warmer than the room. If its screen is blank, put in new batteries." / "Check that the boiler power switch is on. It often looks like a light switch with a red cover, near the boiler or at the top of the basement stairs." / "Check the boiler breaker in your breaker box. If it has tripped, switch it fully off, then on, once. If it trips again, leave it off and request service." / "If only some radiators are cold, check that their valves are turned open."
   - **Other:** no checks, because nothing is known about what it is.
2. **The gas line is its own `warning` entry in the definition,** shown in bold above the checks, for furnace, boiler and water heater. It reads "If you smell gas, leave the home and call your gas company." An electric water heater shows it too, which does no harm.
3. **Kinds version 2 covers all six kinds,** including "Other" with the same four fields, no interval and no checks, so version 2 is one complete set.
4. **Next due counts every provider's visits,** not only those of the provider looking at the page, so the homeowner and the provider see the same date. A second provider could infer that someone serviced the system around a date. Stage 0 has one provider, and the anonymized-history spec decides what a second provider sees.
5. **A date that has passed reads "Tune-up was due in March 2026."** The spec only gives the wording for a date to come, "Next tune-up due: October 2027", and a "next" date in the past would read like a mistake.
6. **The setup time is the system's own `created_at`.** Setup writes the system and its setup entry in one batch with the same time, so no extra lookup is needed.
7. **"Mark registered" uses the same permission as logging a visit,** because the spec's access table gives both to the same rows. A press on a system that is not a new install writes nothing. The entry records "verified on site" truthfully from the tap pass, although it is usually pressed from the office after the manufacturer's site.
8. **One registration per system is a database rule,** a unique index on registration entries, so two presses at once cannot both write.
9. **Quick checks sit below the visit form and above the history,** so the note box stays near the top of a tech's screen. The owner sees no visit form, so for the owner they come right after the details. Phase 3b puts "Request service" right below them.
10. **Signing in ends every older session of that person: one signed-in browser per person.** A lost phone stops working as soon as its owner signs in on another. The cost: a tech who signs in on a laptop is signed out on the phone. If pilot techs work from two devices, keep the newest few sessions instead.
11. **When three codes were sent in 15 minutes, the code form is shown instead of the email form.** That ends the cheapest block: three requests and nothing else. A stranger who also types five wrong codes against each new code can keep an address blocked for as long as they keep at it, because nothing limits how often codes are checked (corrected on 2026-11-28 after the final review). Phase 3b must close this before the domain is verified, and its plan proposes how. That is the price of the five-try limit that stops guessing, and every email-code sign-in has it. Tying each code to the browser that asked would stop the wrong-code trick but bring back the three-request block, so it is not done.
12. **Photos nobody attached are removed on the next upload once they are a day old,** 50 at a time, rows first and then files. A failed clean-up never fails the upload. A photo on a form left open for more than a day has to be taken again.
13. **The product name goes on the pages and on the sender's display name now.** The sending address stays Resend's test sender until Phase 3b verifies the domain.

## Backward compatibility

- **Tag links and keys:** nothing in this plan touches link format version 1, key derivation version 1 or the signature check. Every tag link made so far keeps working.
- **Migration 0003 is additive.** It inserts six kind rows and creates four indexes. No existing row changes. A system set up on version 1 keeps pointing at its version 1 kind, so it shows no interval and no quick checks, as the spec requires. A Phase 2 setup entry, which has no new install flag, reads as not a new install.
- **The registration rule** could only fail to apply if the database already held two registration entries for one system. No code has ever written that type, and Task 7 checks the demo database read-only before applying.
- **Sessions:** existing sessions stay valid. The change only acts when a person signs in again.
- **Email:** the sender's display name changes from "Home systems demo" to "Brownie". The address does not change.
- **The demo database is disposable** (spec section 15). Nothing here is a permanent commitment. From the pilot onward, any database change must keep existing records readable.

## File Structure

| File | Responsibility |
|---|---|
| `package-lock.json` | Refreshed so `npm ci` works |
| `migrations/0003_kinds_v2.sql` | Kinds version 2, one registration per system, indexes |
| `src/records/due.ts` | New. Next due and the warranty deadline, as pure functions |
| `src/records/things.ts` | Kind definitions with interval, quick checks and warning. `getThing` adds the facts next due and the warranty need |
| `src/records/setup.tsx` | Marks fields only some kinds have, and adds the new install box |
| `src/records/system.tsx` | The next due, install and warranty lines, "Not working?", and the route that marks a warranty registered |
| `src/records/photos.ts` | Capped reading of uploads, and removal of photos never attached |
| `src/signin/routes.tsx` | The code form when the code limit is reached |
| `src/signin/session.ts` | Signing in ends older sessions |
| `src/pages/format.ts` | Adds month and year dates |
| `src/pages/layout.tsx`, `src/index.tsx`, `wrangler.jsonc` | The product name |
| `src/access.ts` | Says that logging a visit and marking a warranty share one permission |
| `public/app.css` | The rule that shows a field only for the kinds that have it |
| `test/*.test.ts`, `test/seed.ts` | Tests for all of the above. `test/due.test.ts` is new |
| `README.md`, `docs/measurements.md`, the roadmap | Recorded in Task 7 |

---

### Task 1: The lock file and the product name

**Files:**
- Modify: `package-lock.json`, `src/pages/layout.tsx`, `src/index.tsx`, `wrangler.jsonc`, `test/home.test.ts`, `test/system.test.ts`, `test/email.test.ts`
- Generated: `worker-configuration.d.ts`

**Interfaces:**
- Produces: `APP_NAME` from `src/pages/layout.tsx` is now `"Brownie"`. `EMAIL_FROM` is `"Brownie <onboarding@resend.dev>"`.

- [ ] **Step 1: Create the worktree (controller, before handing out Task 1)**

```bash
git worktree add .claude/worktrees/phase-3a-tech-side -b phase-3a-tech-side main
cd .claude/worktrees/phase-3a-tech-side
```

Plain words for the founder: this makes a second working folder for Phase 3a, on its own branch, so the main folder stays on `main` and nothing there changes until Phase 3a is merged.

- [ ] **Step 2: Refresh the lock file**

```bash
npm install
git status --short
```

Expected: `git status --short` lists only ` M package-lock.json`. `npm install` downloads the libraries into the new worktree and writes the versions it chose into the lock file, which is the fix.

Then prove a clean install now works:

```bash
rm -rf node_modules && npm ci
npm test
```

Expected: `npm ci` ends with `added ... packages` and no `EUSAGE` error. Before this step it failed with "lock file's @types/node@18.19.130 does not satisfy @types/node@26.6.11". `npm test` passes 216 tests.

- [ ] **Step 3: Commit the lock file on its own**

```bash
git add package-lock.json
git commit -m "Refresh the lock file so npm ci works"
```

- [ ] **Step 4: Write the failing tests**

In `test/home.test.ts`, replace:

```ts old=test/home.test.ts
    expect(await res.text()).toContain("Home systems demo");
```

with:

```ts new=test/home.test.ts
    expect(await res.text()).toContain("Brownie");
```

In `test/system.test.ts`, replace every copy of:

```ts old=test/system.test.ts all
Maintained with Home systems demo by
```

with:

```ts new=test/system.test.ts
Maintained with Brownie by
```

In `test/email.test.ts`, replace:

```ts old=test/email.test.ts
      from: "Home systems demo <onboarding@resend.dev>",
```

with:

```ts new=test/email.test.ts
      from: "Brownie <onboarding@resend.dev>",
```

- [ ] **Step 5: Run the tests to verify they fail**

Run: `npm test -- test/home.test.ts test/system.test.ts test/email.test.ts`
Expected: FAIL, 4 tests. The pages and the email still say "Home systems demo".

- [ ] **Step 6: Write the implementation**

In `src/pages/layout.tsx`, replace:

```tsx old=src/pages/layout.tsx
/** The product name is not chosen yet (spec, header). Every page that names the app uses this. */
export const APP_NAME = "Home systems demo";
```

with:

```tsx new=src/pages/layout.tsx
/** The product name, chosen by the founder on 2026-11-27. Every page that names the app uses this. */
export const APP_NAME = "Brownie";
```

In `src/index.tsx`, replace:

```tsx old=src/index.tsx
import { Layout } from "./pages/layout";
```

with:

```tsx new=src/index.tsx
import { APP_NAME, Layout } from "./pages/layout";
```

In `src/index.tsx`, replace:

```tsx old=src/index.tsx
    <Layout title="Home systems demo">
      <h1>Home systems demo</h1>
```

with:

```tsx new=src/index.tsx
    <Layout title={APP_NAME}>
      <h1>{APP_NAME}</h1>
```

In `wrangler.jsonc`, replace:

```jsonc old=wrangler.jsonc
    // Phase 3 replaces it with an address on our own domain.
```

with:

```jsonc new=wrangler.jsonc
    // Phase 3b replaces it with an address on brownietag.com.
```

In `wrangler.jsonc`, replace every copy of:

```jsonc old=wrangler.jsonc all
"EMAIL_FROM": "Home systems demo <onboarding@resend.dev>"
```

with:

```jsonc new=wrangler.jsonc
"EMAIL_FROM": "Brownie <onboarding@resend.dev>"
```

The generated type spells out the sender, so regenerate it:

```bash
npm run types
```

Expected: `worker-configuration.d.ts` now says `EMAIL_FROM: "Brownie <onboarding@resend.dev>"` in both places. It also loses `TAG_MASTER_V0` and `ADMIN_TOKEN`, which Wrangler read from `.dev.vars` on the founder's computer and which a worktree does not have. That is expected and harmless: `src/env.ts` declares both secrets itself.

- [ ] **Step 7: Run every test and the type check**

Run: `npm test`
Expected: PASS, 216 tests.

Run: `npm run typecheck`
Expected: prints nothing after the command line and exits 0.

- [ ] **Step 8: Commit**

```bash
git add src/pages/layout.tsx src/index.tsx wrangler.jsonc worker-configuration.d.ts test/home.test.ts test/system.test.ts test/email.test.ts
git commit -m "Name the product Brownie"
```

---

### Task 2: Kinds version 2, one registration per system, and indexes

Change recorded during execution (2026-11-28, final review): with the unique index alone, an `INSERT OR REPLACE` of a second registration would have deleted the first without firing `logs_no_delete`. Migration 0003 also has a trigger, `logs_one_registration`, that quietly skips a second registration for the same system, like `logs_no_replace` in migration 0002. The test now checks that a second insert and a replace both leave the first entry. The code blocks in this task show the code as first planned.

**Files:**
- Create: `migrations/0003_kinds_v2.sql`
- Modify: `test/records-schema.test.ts`, `test/seed.ts`, `test/setup.test.ts`

**Interfaces:**
- Produces: kinds version 2 rows with fixed ids. Furnace is `bf37e7ff-35d4-4cb5-ae14-0936740a6d09` and Other is `50fdfc9a-20c5-4a33-a32d-77350c6853bb`. A version 2 definition is JSON with `fields`, and optionally `service_every_months` (a number), `quick_checks` (a list of sentences) and `warning` (one sentence). `FURNACE_V2` from `test/seed.ts`. The unique index `logs_one_warranty_registered`, and the indexes `things_by_place`, `places_by_owner` and `sessions_by_person`.

- [ ] **Step 1: Write the failing tests**

```ts file=test/records-schema.test.ts
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { addPerson, addProviderWithThing } from "./seed";

type KindRow = { slug: string; version: number; definition: string };

describe("kinds (spec section 6)", () => {
  it("seeds six kinds at version 1, each with the same four fields", async () => {
    const { results } = await env.DB.prepare("SELECT slug, version, definition FROM kinds WHERE version = 1 ORDER BY rowid").all<KindRow>();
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

describe("kinds version 2 (spec section 6)", () => {
  const v2 = async () => {
    const { results } = await env.DB.prepare("SELECT slug, version, definition FROM kinds WHERE version = 2 ORDER BY rowid").all<KindRow>();
    return Object.fromEntries(results.map((k) => [k.slug, JSON.parse(k.definition)]));
  };

  it("adds all six kinds at version 2 and keeps version 1", async () => {
    expect(Object.keys(await v2())).toEqual(["furnace", "air_conditioner", "heat_pump", "water_heater", "boiler", "other"]);
    const v1 = await env.DB.prepare("SELECT count(*) AS n FROM kinds WHERE version = 1").first<{ n: number }>();
    expect(v1?.n).toBe(6);
  });

  it("adds Filter size to furnace, air conditioner and heat pump only", async () => {
    const kinds = await v2();
    for (const [slug, definition] of Object.entries(kinds)) {
      const keys = definition.fields.map((f: { key: string }) => f.key);
      const withFilter = ["furnace", "air_conditioner", "heat_pump"].includes(slug);
      expect(keys).toEqual(["manufacturer", "model", "serial", "year_made", ...(withFilter ? ["filter_size"] : [])]);
    }
    expect(kinds.furnace.fields[4]).toEqual({ key: "filter_size", label: "Filter size" });
  });

  it("gives every kind but Other a 12 month interval and three or four quick checks", async () => {
    for (const [slug, definition] of Object.entries(await v2())) {
      if (slug === "other") {
        expect(definition.service_every_months).toBeUndefined();
        expect(definition.quick_checks).toBeUndefined();
      } else {
        expect(definition.service_every_months).toBe(12);
        expect(definition.quick_checks.length).toBeGreaterThanOrEqual(3);
        expect(definition.quick_checks.length).toBeLessThanOrEqual(4);
      }
    }
  });

  it("carries the gas line on furnace, boiler and water heater only", async () => {
    const gas = "If you smell gas, leave the home and call your gas company.";
    for (const [slug, definition] of Object.entries(await v2())) {
      expect(definition.warning).toBe(["furnace", "boiler", "water_heater"].includes(slug) ? gas : undefined);
    }
  });

  it("uses no em dashes in any text a homeowner sees", async () => {
    const { results } = await env.DB.prepare("SELECT definition FROM kinds").all<{ definition: string }>();
    for (const kind of results) expect(kind.definition).not.toMatch(/\u2014/);
  });
});

describe("warranty registration (spec section 8.6)", () => {
  it("allows one warranty_registered entry per system", async () => {
    const { thingId, techId } = await addProviderWithThing();
    const other = await addProviderWithThing();
    const mark = (id: string, thing: string, person: string) =>
      env.DB.prepare(
        `INSERT INTO logs (id, thing_id, type, author_person_id, card, verified_on_site, created_at)
         VALUES (?, ?, 'warranty_registered', ?, '{}', 0, 1)`,
      )
        .bind(id, thing, person)
        .run();
    await mark("w1", thingId, techId);
    await expect(mark("w2", thingId, techId)).rejects.toThrow(/UNIQUE/);
    await mark("w3", other.thingId, other.techId);
  });
});

describe("indexes (Phase 3a)", () => {
  it("indexes systems by home, homes by owner and sessions by person", async () => {
    const { results } = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type = 'index'").all<{ name: string }>();
    expect(results.map((r) => r.name)).toEqual(expect.arrayContaining(["things_by_place", "places_by_owner", "sessions_by_person"]));
  });
});

describe("logs are append-only (spec section 6)", () => {
  it("ignores INSERT OR REPLACE over an existing entry", async () => {
    const { thingId } = await addProviderWithThing();
    const log = await env.DB.prepare("SELECT id, card FROM logs WHERE thing_id = ?").bind(thingId).first<{ id: string; card: string }>();
    await env.DB.prepare(
      `INSERT OR REPLACE INTO logs (id, thing_id, type, author_person_id, card, verified_on_site, created_at)
       SELECT id, thing_id, type, author_person_id, '{"rewritten":true}', 0, created_at FROM logs WHERE id = ?`,
    )
      .bind(log!.id)
      .run();
    const after = await env.DB.prepare("SELECT card, verified_on_site FROM logs WHERE id = ?").bind(log!.id).first();
    expect(after).toEqual({ card: log!.card, verified_on_site: 1 });
  });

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

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- test/records-schema.test.ts`
Expected: FAIL, 4 tests: no version 2 kinds, no filter size, a second registration is accepted, and the indexes are missing. Two of the new tests pass already, because they check every version 2 kind and there are none yet.

- [ ] **Step 3: Write the migration**

The quick-check wording is the founder-approved text from "Decisions this plan makes". It has no apostrophes and no semicolons, so it needs no escaping in SQL.

```sql file=migrations/0003_kinds_v2.sql
-- Phase 3a (spec section 6): kinds version 2, at most one warranty registration per system, and
-- indexes for the pages that look up homes, systems and sessions by person. Additive only:
-- nothing that exists is changed.

-- Kinds version 2 sits beside version 1. Setup offers the newest version of each kind. A system set
-- up on version 1 keeps pointing at its version 1 row, so it shows no interval and no quick checks.
--
-- service_every_months is a starting value, to be checked with a pilot provider. "Other" has none.
-- quick_checks are safe for a homeowner: no tools, and nothing that opens a cover or touches gas
-- or wiring. A pilot provider reviews the wording before the demo. Changing it later takes one
-- small migration that updates these rows, which is allowed because kinds are not history.
-- The text has no apostrophes and no semicolons, so it needs no escaping.
INSERT INTO kinds (id, slug, version, name, definition, created_at)
  SELECT column1, column2, 2, column3, json(column4), CAST(strftime('%s', 'now') AS INTEGER) * 1000
  FROM (VALUES
    ('bf37e7ff-35d4-4cb5-ae14-0936740a6d09', 'furnace', 'Furnace', '{
      "fields": [
        {"key": "manufacturer", "label": "Manufacturer"},
        {"key": "model", "label": "Model"},
        {"key": "serial", "label": "Serial number"},
        {"key": "year_made", "label": "Year made"},
        {"key": "filter_size", "label": "Filter size"}
      ],
      "service_every_months": 12,
      "warning": "If you smell gas, leave the home and call your gas company.",
      "quick_checks": [
        "Set the thermostat to Heat and warmer than the room. If its screen is blank, put in new batteries.",
        "Check that the furnace power switch is on. It looks like a light switch, on or near the furnace.",
        "Check the furnace breaker in your breaker box. If it has tripped, switch it fully off, then on, once. If it trips again, leave it off and request service.",
        "Check the air filter. If you cannot see light through it, replace it."
      ]
    }'),
    ('022705d6-6c99-49f7-8afb-a1984be8d700', 'air_conditioner', 'Air conditioner', '{
      "fields": [
        {"key": "manufacturer", "label": "Manufacturer"},
        {"key": "model", "label": "Model"},
        {"key": "serial", "label": "Serial number"},
        {"key": "year_made", "label": "Year made"},
        {"key": "filter_size", "label": "Filter size"}
      ],
      "service_every_months": 12,
      "quick_checks": [
        "Set the thermostat to Cool and cooler than the room. If its screen is blank, put in new batteries.",
        "Check the air conditioner breaker in your breaker box. If it has tripped, switch it fully off, then on, once. If it trips again, leave it off and request service.",
        "Check the air filter. If you cannot see light through it, replace it.",
        "Clear leaves, grass and anything stacked against the outdoor unit."
      ]
    }'),
    ('8e978fe1-a83b-4751-b1d7-0b083b074eea', 'heat_pump', 'Heat pump', '{
      "fields": [
        {"key": "manufacturer", "label": "Manufacturer"},
        {"key": "model", "label": "Model"},
        {"key": "serial", "label": "Serial number"},
        {"key": "year_made", "label": "Year made"},
        {"key": "filter_size", "label": "Filter size"}
      ],
      "service_every_months": 12,
      "quick_checks": [
        "Set the thermostat to Heat or Cool, past the room temperature. If its screen is blank, put in new batteries.",
        "Check the heat pump breakers in your breaker box. If one has tripped, switch it fully off, then on, once. If it trips again, leave it off and request service.",
        "Check the air filter. If you cannot see light through it, replace it.",
        "Clear leaves, snow and anything stacked against the outdoor unit. A little frost in winter is normal, and the unit clears it by itself."
      ]
    }'),
    ('05bab506-2d23-4ad6-b9ae-bacf6276d179', 'water_heater', 'Water heater', '{
      "fields": [
        {"key": "manufacturer", "label": "Manufacturer"},
        {"key": "model", "label": "Model"},
        {"key": "serial", "label": "Serial number"},
        {"key": "year_made", "label": "Year made"}
      ],
      "service_every_months": 12,
      "warning": "If you smell gas, leave the home and call your gas company.",
      "quick_checks": [
        "Try another tap. If only one tap runs cold, the problem is likely that tap.",
        "After a lot of hot water use, such as several showers, wait an hour for the tank to heat up again.",
        "For an electric water heater, check its breaker in your breaker box. If it has tripped, switch it fully off, then on, once. If it trips again, leave it off and request service.",
        "If water is leaking from the tank, keep clear of it and request service."
      ]
    }'),
    ('99d85f79-9033-42e8-bb6d-1d1d2c61a06b', 'boiler', 'Boiler', '{
      "fields": [
        {"key": "manufacturer", "label": "Manufacturer"},
        {"key": "model", "label": "Model"},
        {"key": "serial", "label": "Serial number"},
        {"key": "year_made", "label": "Year made"}
      ],
      "service_every_months": 12,
      "warning": "If you smell gas, leave the home and call your gas company.",
      "quick_checks": [
        "Set the thermostat to Heat and warmer than the room. If its screen is blank, put in new batteries.",
        "Check that the boiler power switch is on. It often looks like a light switch with a red cover, near the boiler or at the top of the basement stairs.",
        "Check the boiler breaker in your breaker box. If it has tripped, switch it fully off, then on, once. If it trips again, leave it off and request service.",
        "If only some radiators are cold, check that their valves are turned open."
      ]
    }'),
    ('50fdfc9a-20c5-4a33-a32d-77350c6853bb', 'other', 'Other', '{
      "fields": [
        {"key": "manufacturer", "label": "Manufacturer"},
        {"key": "model", "label": "Model"},
        {"key": "serial", "label": "Serial number"},
        {"key": "year_made", "label": "Year made"}
      ]
    }'));

-- A system is marked registered at most once (spec section 8.6), so a second press writes nothing.
CREATE UNIQUE INDEX logs_one_warranty_registered ON logs (thing_id) WHERE type = 'warranty_registered';

-- Lookups by home, by owner and by person: the homeowner's and provider's pages in Phase 3b, and
-- ending a person's older sessions when they sign in again.
CREATE INDEX things_by_place ON things (place_id);
CREATE INDEX places_by_owner ON places (owner_person_id);
CREATE INDEX sessions_by_person ON sessions (person_id);
```

Setup offers the newest version of each kind, so the setup tests must now choose the version 2 furnace. The version 1 furnace stays in use for systems seeded as Phase 2 left them.

In `test/seed.ts`, replace:

```ts old=test/seed.ts
/** The furnace kind seeded by migrations/0002_records.sql. */
export const FURNACE = "e339d82b-e00f-428a-b941-4aa1a474ffc2";
```

with:

```ts new=test/seed.ts
/** The furnace kind at version 1, seeded by migrations/0002_records.sql. */
export const FURNACE = "e339d82b-e00f-428a-b941-4aa1a474ffc2";
/** The furnace kind at version 2, seeded by migrations/0003_kinds_v2.sql. Setup offers this one. */
export const FURNACE_V2 = "bf37e7ff-35d4-4cb5-ae14-0936740a6d09";
```

In `test/setup.test.ts`, replace:

```ts old=test/setup.test.ts
import { FURNACE, addBlankTag,
```

with:

```ts new=test/setup.test.ts
import { FURNACE_V2, addBlankTag,
```

In `test/setup.test.ts`, replace:

```ts old=test/setup.test.ts
    kind_id: FURNACE,
    field_manufacturer
```

with:

```ts new=test/setup.test.ts
    kind_id: FURNACE_V2,
    field_manufacturer
```

In `test/setup.test.ts`, replace:

```ts old=test/setup.test.ts
      kind_id: FURNACE,
      name: "Furnace"
```

with:

```ts new=test/setup.test.ts
      kind_id: FURNACE_V2,
      name: "Furnace"
```

- [ ] **Step 4: Run every test and the type check**

Run: `npm test`
Expected: PASS, 223 tests.

Run: `npm run typecheck`
Expected: prints nothing after the command line and exits 0.

Also apply the migrations to a local database once, because Wrangler's own migration runner splits SQL differently from the test helper:

```bash
npx wrangler d1 migrations apply DB --local
```

Expected: lists `0003_kinds_v2.sql` with a check mark. On a computer whose local database is older, it applies only the new file.

- [ ] **Step 5: Commit**

```bash
git add migrations/0003_kinds_v2.sql test/records-schema.test.ts test/seed.ts test/setup.test.ts
git commit -m "Add kinds version 2, one warranty registration per system, and lookup indexes"
```

---

### Task 3: Sign-in that a stranger cannot block, and one session per person

Change recorded during execution (2026-11-28, final review): the code form said a code was on its way even when the limit had stopped a new one. It now says "Check your email for the newest 6-digit code sent to ...", which is true in every case. The code blocks in this task show the code as first planned.

**Files:**
- Modify: `src/signin/routes.tsx`, `src/signin/session.ts`, `test/signin.test.ts`

**Interfaces:**
- Consumes: the `sessions_by_person` index from Task 2, which keeps the new delete fast.
- Produces: `startSession(c, personId)` keeps its signature. It now ends the person's older sessions and the session this browser held before. `createSession`, which tests use to sign someone in directly, is unchanged.

- [ ] **Step 1: Write the failing tests**

```ts file=test/signin.test.ts
import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { sha256Hex } from "../src/bytes";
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

  it("sends no fourth code within 15 minutes, but still takes the newest one", async () => {
    const email = newEmail();
    // A stranger asks for three codes for someone else's address.
    for (let i = 0; i < 3; i++) expect((await new Browser().post("/signin", { email, next: "/" })).status).toBe(200);
    const newest = codeSentTo(logSpy, email);

    // The owner of the address asks next. No fourth email goes out, but the code form is shown,
    // so the newest code in their inbox still signs them in.
    const owner = new Browser();
    const res = await owner.post("/signin", { email, next: "/" });
    expect(res.status).toBe(429);
    const page = await res.text();
    expect(page).toContain("Three codes were sent to this address in the last 15 minutes.");
    expect(page).toContain('autocomplete="one-time-code"');
    const sent = logSpy.mock.calls.filter(([line]) => String(line).includes(`"to":"${email}"`));
    expect(sent).toHaveLength(3);
    expect((await owner.post("/signin/code", { email, code: newest, next: "/" })).status).toBe(303);
  });

  it("ends the person's older sessions when they sign in again", async () => {
    const person = await addPerson();
    const lostPhone = await signedInAs(person.id);
    const newPhone = new Browser();
    await newPhone.post("/signin", { email: person.email, next: "/" });
    await newPhone.post("/signin/code", { email: person.email, code: codeSentTo(logSpy, person.email), next: "/" });
    expect(await (await newPhone.get("/signin")).text()).toContain(`Signed in as ${person.email}.`);
    expect(await (await lostPhone.get("/signin")).text()).toContain("Send code");
  });

  it("ends the session a browser held before when someone else signs in on it", async () => {
    const first = await addPerson();
    const second = await addPerson();
    const browser = await signedInAs(first.id);
    const firstToken = browser.cookies.get("sid")!;
    await browser.post("/signin", { email: second.email, next: "/" });
    await browser.post("/signin/code", { email: second.email, code: codeSentTo(logSpy, second.email), next: "/" });
    const row = await env.DB.prepare("SELECT count(*) AS n FROM sessions WHERE token_hash = ?")
      .bind(await sha256Hex(firstToken))
      .first<{ n: number }>();
    expect(row?.n).toBe(0);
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

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- test/signin.test.ts`
Expected: FAIL, 3 tests. The fourth request shows the email form, and older sessions stay signed in.

- [ ] **Step 3: Write the implementation**

In `src/signin/routes.tsx`, replace:

```tsx old=src/signin/routes.tsx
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
```

with:

```tsx new=src/signin/routes.tsx
  const made = await createLoginCode(c.env.DB, email);
  if (!made) {
    // The code form, not the email form, so whoever holds the newest code can still use it. Otherwise
    // a stranger could ask for three codes and keep the owner of the address out for 15 minutes.
    return c.html(
      <CodeForm
        next={next}
        email={email}
        message="Three codes were sent to this address in the last 15 minutes. Enter the newest one, or wait and ask again."
      />,
      429,
    );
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

/**
 * Signs this browser in. It first ends every older session of this person, so a lost phone stops
 * working once its owner signs in on another, and ends whatever session this browser held before.
 */
export async function startSession(c: Context<AppEnv>, personId: string): Promise<void> {
  // ponytail: one signed-in browser per person. If pilot techs work from two devices, keep the newest few instead.
  const previous = getCookie(c, COOKIE);
  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM sessions WHERE person_id = ?").bind(personId),
    c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(previous ? await sha256Hex(previous) : ""),
  ]);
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
Expected: PASS, 225 tests.

Run: `npm run typecheck`
Expected: prints nothing after the command line and exits 0.

- [ ] **Step 5: Commit**

```bash
git add src/signin/routes.tsx src/signin/session.ts test/signin.test.ts
git commit -m "Keep sign-in open to the owner of an address, and end older sessions on sign-in"
```

---

### Task 4: Capped photo reads and removing photos nobody attached

Change recorded during execution (2026-11-27, task review): joining a body that arrived in very many small pieces passed one argument per piece to `concatBytes`, which fails past about 100,000 pieces and would have answered 500. `readUpTo` now copies the pieces into one buffer of the final size, and a test sends 300,000 one-byte pieces. The code blocks in this task show the code as first planned.

Change recorded during execution (2026-11-28, final review): the stray photo query checked each photo against the systems and the log entries one at a time, so every upload read those tables once per photo, enough to use up D1's free daily reads during the pilot. It now subtracts the photos in use as sets, reading each table once, and the test also keeps a label photo. The code blocks in this task show the code as first planned.

**Files:**
- Modify: `src/records/photos.ts`, `test/photos.test.ts`

**Interfaces:**
- Produces, from `src/records/photos.ts`: `readUpTo(body: ReadableStream<Uint8Array> | null, max: number): Promise<Uint8Array | null>` (null once the body passes `max` bytes) and `removeStrayPhotos(env, now = Date.now()): Promise<void>`.

- [ ] **Step 1: Write the failing tests**

```ts file=test/photos.test.ts
import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Browser, signedInAs } from "./browser";
import { addPerson, addPhoto, addProvider, addProviderWithThing, addThing } from "./seed";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

function upload(browser: Browser, body: Uint8Array, origin = browser.base): Promise<Response> {
  return browser.send("/photos", { method: "POST", body, headers: { "content-type": "image/jpeg", origin } });
}

afterEach(() => vi.restoreAllMocks());

/** Puts a file in R2 for a photo row that a seed helper created. */
const storeFile = (id: string) => env.PHOTOS.put(id, JPEG);

describe("POST /photos (spec sections 9 and 11)", () => {
  it("stores a JPEG from a signed-in person and returns its id", async () => {
    const person = await addPerson({ id: await addProvider(), role: "tech" });
    const res = await upload(await signedInAs(person.id), JPEG);
    expect(res.status).toBe(201);
    const { id } = await res.json<{ id: string }>();

    const row = await env.DB.prepare("SELECT uploaded_by_person_id, bytes FROM photos WHERE id = ?").bind(id).first();
    expect(row).toEqual({ uploaded_by_person_id: person.id, bytes: JPEG.length });
    expect(new Uint8Array(await (await env.PHOTOS.get(id))!.arrayBuffer())).toEqual(JPEG);
  });

  it("refuses a signed-in person who is not a provider's tech", async () => {
    const person = await addPerson();
    const res = await upload(await signedInAs(person.id), JPEG);
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "Only a provider's tech can add photos." });
  });

  it("refuses someone who is not signed in", async () => {
    expect((await upload(new Browser(), JPEG)).status).toBe(401);
  });

  it("refuses an upload sent from another site", async () => {
    const person = await addPerson({ id: await addProvider(), role: "tech" });
    expect((await upload(await signedInAs(person.id), JPEG, "https://evil.example")).status).toBe(403);
  });

  it("refuses a file that is not a JPEG", async () => {
    const person = await addPerson({ id: await addProvider(), role: "tech" });
    const res = await upload(await signedInAs(person.id), new TextEncoder().encode("<svg></svg>"));
    expect(res.status).toBe(415);
    expect(await res.json()).toEqual({ error: "Only JPEG photos can be added." });
  });

  it("refuses a photo over 2 MB", async () => {
    const person = await addPerson({ id: await addProvider(), role: "tech" });
    const big = new Uint8Array(2 * 1024 * 1024 + 1);
    big.set(JPEG);
    expect((await upload(await signedInAs(person.id), big)).status).toBe(413);
  });

  it("stops reading a photo once it passes 2 MB, even when its size is not declared", async () => {
    const person = await addPerson({ id: await addProvider(), role: "tech" });
    const chunk = new Uint8Array(256 * 1024);
    chunk.set(JPEG);
    let pulled = 0;
    // 40 pieces of 256 KB is 10 MB, sent without a Content-Length header.
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1;
        if (pulled > 40) controller.close();
        else controller.enqueue(chunk.slice());
      },
    });
    const res = await (await signedInAs(person.id)).send("/photos", {
      method: "POST",
      body,
      headers: { "content-type": "image/jpeg", origin: "http://localhost" },
      duplex: "half",
    } as RequestInit);
    expect(res.status).toBe(413);
    // 2 MB is 8 pieces, so reading stops at the 9th, well before the 40th.
    expect(pulled).toBeLessThan(20);
  });

  it("turns away a person who uploads far more than 20 photos a minute", async () => {
    const person = await addPerson({ id: await addProvider(), role: "tech" });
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
    const person = await addPerson({ id: await addProvider(), role: "tech" });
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

describe("stray photos (spec section 11)", () => {
  it("removes photos never attached after a day, with their files, on the next upload", async () => {
    const { thingId, techId, providerId, unitPhotoId } = await addProviderWithThing();
    const onLog = await addPhoto(techId);
    await env.DB.prepare(
      `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, photo_ids, verified_on_site, created_at)
       VALUES (?, ?, 'visit', ?, ?, '{}', ?, 0, ?)`,
    )
      .bind(crypto.randomUUID(), thingId, techId, providerId, JSON.stringify([onLog]), Date.now())
      .run();
    const stray = await addPhoto(techId);
    const recent = await addPhoto(techId);
    const twoDaysAgo = Date.now() - 2 * 86_400_000;
    await env.DB.prepare("UPDATE photos SET created_at = ? WHERE id IN (?, ?, ?)").bind(twoDaysAgo, stray, unitPhotoId, onLog).run();
    for (const id of [stray, recent, unitPhotoId, onLog]) await storeFile(id);

    expect((await upload(await signedInAs(techId), JPEG)).status).toBe(201);

    const { results } = await env.DB.prepare("SELECT id FROM photos WHERE id IN (?, ?, ?, ?)").bind(stray, recent, unitPhotoId, onLog).all<{ id: string }>();
    expect(results.map((r) => r.id).sort()).toEqual([recent, unitPhotoId, onLog].sort());
    expect(await env.PHOTOS.get(stray)).toBeNull();
    for (const id of [recent, unitPhotoId, onLog]) expect(await env.PHOTOS.get(id)).not.toBeNull();
  });

  it("still stores the new photo when clearing strays fails", async () => {
    const person = await addPerson({ id: await addProvider(), role: "tech" });
    vi.spyOn(console, "error").mockImplementation(() => {});
    await env.DB.prepare("ALTER TABLE logs RENAME TO logs_off").run();
    try {
      expect((await upload(await signedInAs(person.id), JPEG)).status).toBe(201);
    } finally {
      await env.DB.prepare("ALTER TABLE logs_off RENAME TO logs").run();
    }
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- test/photos.test.ts`
Expected: FAIL, 2 tests. The upload reads all 41 pieces ("expected 41 to be less than 20"), and the stray photo is still there. The third new test, an upload while clearing strays fails, passes already: it guards the behaviour Step 3 adds.

- [ ] **Step 3: Write the implementation**

```ts file=src/records/photos.ts
// Photos (spec sections 9 and 11). The file is kept in R2 and a row in the photos table records
// who uploaded it. A photo is attached to a system or a log entry only when someone confirms.

import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { accessFor, canSeePhoto, type PhotoUse } from "../access";
import { concatBytes } from "../bytes";
import type { AppEnv, Bindings } from "../env";
import { signedIn } from "../signin/session";
import { getThing } from "./things";

export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const DAY = 86_400_000;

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

/** The whole body, or null as soon as it passes max bytes. Never reads further than that. */
export async function readUpTo(body: ReadableStream<Uint8Array> | null, max: number): Promise<Uint8Array | null> {
  if (!body) return new Uint8Array();
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return concatBytes(...chunks);
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
}

/**
 * Removes photos uploaded more than a day ago that were never attached to a system or a log entry:
 * the rows first, then their files. Each upload runs it, the way each new tap pass clears expired ones.
 */
export async function removeStrayPhotos(env: Pick<Bindings, "DB" | "PHOTOS">, now = Date.now()): Promise<void> {
  // ponytail: runs only when someone uploads, 50 at a time. A daily scheduled run is the upgrade if uploads ever stop for long.
  const { results } = await env.DB.prepare(
    `DELETE FROM photos WHERE id IN (
       SELECT p.id FROM photos p
       WHERE p.created_at < ?
         AND NOT EXISTS (SELECT 1 FROM things t WHERE t.unit_photo_id = p.id OR t.label_photo_id = p.id)
         AND NOT EXISTS (SELECT 1 FROM logs l, json_each(l.photo_ids) j WHERE j.value = p.id)
       LIMIT 50)
     RETURNING id`,
  )
    .bind(now - DAY)
    .all<{ id: string }>();
  if (results.length) await env.PHOTOS.delete(results.map((r) => r.id));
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
  // Only a provider's tech takes photos in Stage 0, so nobody else can fill the photo store.
  if (!me.providerId) return c.json({ error: "Only a provider's tech can add photos." }, 403);

  // Spec section 11 asks for 20 a minute per session. Counting per person is the same for a tech
  // with one phone and stricter for one with two.
  if (!(await c.env.PHOTO_LIMITER.limit({ key: me.personId })).success) {
    return c.json({ error: "Too many photos in a minute. Wait a moment, then try again." }, 429);
  }

  // Refuse early when the size is declared, and stop reading at the limit when it is not.
  if (Number(c.req.header("content-length") ?? 0) > MAX_PHOTO_BYTES) {
    return c.json({ error: "That photo is too large." }, 413);
  }
  const bytes = await readUpTo(c.req.raw.body, MAX_PHOTO_BYTES);
  if (!bytes) return c.json({ error: "That photo is too large." }, 413);
  if (!isJpeg(bytes)) return c.json({ error: "Only JPEG photos can be added." }, 415);

  try {
    await removeStrayPhotos(c.env);
  } catch (error) {
    // Housekeeping never stops a tech's upload.
    console.error(JSON.stringify({ event: "stray_photos_failed", message: String(error) }));
  }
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

- [ ] **Step 4: Run every test and the type check**

Run: `npm test`
Expected: PASS, 228 tests. The setup test that breaks the logs table on purpose still passes, because a failed clean-up never fails the upload.

Run: `npm run typecheck`
Expected: prints nothing after the command line and exits 0.

- [ ] **Step 5: Commit**

```bash
git add src/records/photos.ts test/photos.test.ts
git commit -m "Cap photo reads at 2 MB and remove photos never attached"
```

---

### Task 5: Setup on kinds version 2, with per-kind fields and the new install box

**Files:**
- Modify: `src/records/things.ts`, `src/records/setup.tsx`, `public/app.css`, `test/setup.test.ts`, `test/things.test.ts`, `test/scenes.test.ts`

**Interfaces:**
- Consumes: kinds version 2 from Task 2.
- Produces, from `src/records/things.ts`: `KindDefinition = { fields: KindField[]; service_every_months: number | null; quick_checks: string[]; warning: string | null }`, `readDefinition(json: string): KindDefinition`, and `Kind = { id; slug; name } & KindDefinition`. `setUpTag` takes a new required field, `newInstall: boolean`, and the setup entry's card becomes `{ tag_uid, new_install }`. Options carry `class="k-<slug>"` and a field only some kinds have sits in `<p class="only for-<slug> ...">`.

- [ ] **Step 1: Write the failing tests**

```ts file=test/setup.test.ts
import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setUpTag } from "../src/records/setup";
import { listKinds } from "../src/records/things";
import { getTag } from "../src/tags/registry";
import { simulateTap } from "../src/tags/simulator";
import { BASE, Browser, codeSentTo, signedInAs } from "./browser";
import { FURNACE_V2, addBlankTag, addPerson, addPhoto, addProvider, addProviderWithThing } from "./seed";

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
    kind_id: FURNACE_V2,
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

  it("marks each kind and the fields only some kinds have, so the stylesheet shows the chosen kind's", async () => {
    const { browser, uid } = await techAtBlankTag();
    const page = await (await browser.get(`/setup/${uid}`)).text();
    expect(page).toContain(`<option value="${FURNACE_V2}" class="k-furnace">Furnace</option>`);
    expect(page).toMatch(/<p class="only for-furnace for-air_conditioner for-heat_pump"><label>Filter size<input name="field_filter_size"/);
    // Fields every kind has are always shown.
    expect(page).toMatch(/<p><label>Model<input name="field_model"/);
  });

  it("offers the new install box, off by default", async () => {
    const { browser, uid } = await techAtBlankTag();
    const page = await (await browser.get(`/setup/${uid}`)).text();
    expect(page).toContain("This is a new install");
    expect(page).toMatch(/<input type="checkbox" name="new_install" value="1"\/>/);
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
      kind_id: FURNACE_V2,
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
    expect(JSON.parse(log!.card as string)).toEqual({ tag_uid: uid, new_install: false });
  });

  it("records a new install on the setup entry", async () => {
    const { browser, uid } = await techAtBlankTag();
    const res = await confirm(browser, uid, { new_install: "1" });
    const thingId = res.headers.get("location")!.replace("/s/", "");
    const log = await env.DB.prepare("SELECT card FROM logs WHERE thing_id = ? AND type = 'setup'").bind(thingId).first<{ card: string }>();
    expect(JSON.parse(log!.card)).toEqual({ tag_uid: uid, new_install: true });
  });

  it("keeps the filter size for a furnace and drops it for a water heater", async () => {
    const kinds = await listKinds(env.DB);
    const waterHeater = kinds.find((k) => k.slug === "water_heater")!.id;
    const details = async (fields: Record<string, string>) => {
      const { browser, uid } = await techAtBlankTag();
      const res = await confirm(browser, uid, { field_filter_size: "16x25x1", ...fields });
      const row = await env.DB.prepare("SELECT details FROM things WHERE id = ?")
        .bind(res.headers.get("location")!.replace("/s/", ""))
        .first<{ details: string }>();
      return JSON.parse(row!.details);
    };
    expect((await details({})).filter_size).toBe("16x25x1");
    expect(await details({ kind_id: waterHeater })).not.toHaveProperty("filter_size");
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
    const res = await confirm(browser, uid, { unit_photo_id: "", field_model: "XR-15", new_install: "1" });
    expect(res.status).toBe(400);
    const page = await res.text();
    expect(page).toContain("Add a photo of the unit.");
    expect(page).toContain('value="XR-15"');
    expect(page).toMatch(/name="new_install" value="1" checked=""/);
  });

  it("asks for the kind, and for a year made with four digits", async () => {
    const { browser, uid } = await techAtBlankTag();
    expect(await (await confirm(browser, uid, { kind_id: "" })).text()).toContain("Choose what kind of system this is.");
    expect(await (await confirm(browser, uid, { field_year_made: "19" })).text()).toContain("four digits");
  });

  it("refuses a photo that someone else uploaded", async () => {
    const someone = await addPerson();
    const { browser, uid } = await techAtBlankTag();
    const refused = await addPhoto(someone.id);
    const res = await confirm(browser, uid, { unit_photo_id: refused });
    expect(res.status).toBe(400);
    const page = await res.text();
    expect(page).toContain("Take the photo of the unit again.");
    expect(page).not.toContain(refused);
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
        newInstall: false,
      });

    expect(await setUp()).toMatch(/^[0-9a-f-]{36}$/);
    const tables = ["places", "things", "grants", "logs"];
    const before = await Promise.all(tables.map(count));
    expect(await setUp()).toBeNull();
    expect(await Promise.all(tables.map(count))).toEqual(before);
  });
});
```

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

  it("offers version 2, with its filter size, interval, quick checks and gas line", async () => {
    const kinds = await listKinds(env.DB);
    const furnace = kinds.find((k) => k.slug === "furnace")!;
    expect(furnace.fields.map((f) => f.key)).toContain("filter_size");
    expect(furnace.service_every_months).toBe(12);
    expect(furnace.quick_checks).toHaveLength(4);
    expect(furnace.warning).toBe("If you smell gas, leave the home and call your gas company.");
    expect(kinds.find((k) => k.slug === "other")).toMatchObject({ service_every_months: null, quick_checks: [], warning: null });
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

In `test/scenes.test.ts`, replace:

```ts old=test/scenes.test.ts
    const furnace = form.match(/<option value="([^"]+)">Furnace<\/option>/)![1];
```

with:

```ts new=test/scenes.test.ts
    const furnace = form.match(/<option value="([^"]+)"[^>]*>Furnace<\/option>/)![1];
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- test/setup.test.ts test/things.test.ts test/scenes.test.ts`
Expected: FAIL, 6 tests: no kind classes, no new install box, setup cards without `new_install`, and kinds without interval, checks or warning. The filter size test passes already, because the server has always kept only the chosen kind's fields; it stays as a guard. `npm run typecheck` also reports `newInstall` and the three new kind properties as unknown.

- [ ] **Step 3: Write the implementation**

```ts file=src/records/things.ts
// Reading records: systems, their history, the kinds of system, and a tech's recent homes.

import type { Access } from "../access";

export type KindField = { key: string; label: string };

/** What a kind's definition holds (spec section 6). Version 1 has fields only. */
export type KindDefinition = {
  fields: KindField[];
  /** Months between tune-ups, or null for a kind without an interval. */
  service_every_months: number | null;
  /** Safe checks a homeowner can make before asking for service. */
  quick_checks: string[];
  /** A safety line shown above the checks, such as the gas warning. */
  warning: string | null;
};

export type Kind = { id: string; slug: string; name: string } & KindDefinition;

/** Reads a definition from the database, filling in what version 1 leaves out. */
export function readDefinition(json: string): KindDefinition {
  const d = JSON.parse(json);
  return {
    fields: d.fields,
    service_every_months: d.service_every_months ?? null,
    quick_checks: d.quick_checks ?? [],
    warning: d.warning ?? null,
  };
}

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
  return results.map((k) => ({ id: k.id, slug: k.slug, name: k.name, ...readDefinition(k.definition) }));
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
  new_install: boolean;
};

/** Every field any kind shows, in the order the kinds list them. */
function allFields(kinds: Kind[]): KindField[] {
  const seen = new Map<string, KindField>();
  for (const kind of kinds) for (const field of kind.fields) if (!seen.has(field.key)) seen.set(field.key, field);
  return [...seen.values()];
}

/**
 * For a field only some kinds have, the classes public/app.css uses to show it once one of those
 * kinds is chosen. Undefined for a field every kind has.
 */
function onlyFor(field: KindField, kinds: Kind[]): string | undefined {
  const owners = kinds.filter((kind) => kind.fields.some((f) => f.key === field.key));
  return owners.length === kinds.length ? undefined : ["only", ...owners.map((kind) => `for-${kind.slug}`)].join(" ");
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
                <option value={kind.id} class={`k-${kind.slug}`} selected={kind.id === values.kind_id}>
                  {kind.name}
                </option>
              ))}
            </select>
          </label>
        </p>
        {allFields(props.kinds).map((field) => (
          <p class={onlyFor(field, props.kinds)}>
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
        <label class="choice">
          <input type="checkbox" name="new_install" value="1" checked={values.new_install} />
          This is a new install
        </label>
        <p class="hint">Tick it if you installed this equipment on this visit.</p>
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
    new_install: text("new_install") === "1",
  };
}

/** What is wrong with the form, in plain words, or null when it can be saved. */
async function problemWith(db: D1Database, values: SetupValues, kinds: Kind[], me: SignedIn, providerId: string): Promise<{ message: string; clear?: "unit_photo_id" | "label_photo_id" } | null> {
  if (!kinds.some((k) => k.id === values.kind_id)) return { message: "Choose what kind of system this is." };
  if ([...Object.values(values.fields), values.new_place_label].some((v) => v.length > MAX_TEXT)) {
    return { message: `Each box holds up to ${MAX_TEXT} letters.` };
  }
  const year = values.fields.year_made;
  if (year && !/^(19|20)\d\d$/.test(year)) return { message: "Year made should be four digits, like 2019." };
  if (!values.unit_photo_id) return { message: "Add a photo of the unit." };
  if (!(await isOwnUnusedPhoto(db, values.unit_photo_id, me.personId))) return { message: "Take the photo of the unit again.", clear: "unit_photo_id" };
  if (values.label_photo_id && !(await isOwnUnusedPhoto(db, values.label_photo_id, me.personId))) {
    return { message: "Take the photo of the label again.", clear: "label_photo_id" };
  }
  if (values.place !== "new") {
    const place = await db
      .prepare("SELECT created_by_provider_id FROM places WHERE id = ?")
      .bind(values.place)
      .first<{ created_by_provider_id: string }>();
    if (place?.created_by_provider_id !== providerId) return { message: "Choose the home again." };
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
    /** The equipment was installed on this visit (spec section 8.2, step 6). */
    newInstall: boolean;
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
      .bind(crypto.randomUUID(), thingId, s.me.personId, s.providerId, JSON.stringify({ tag_uid: s.uid, new_install: s.newInstall }), s.pass.created_at, now, s.uid, thingId),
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

  const empty: SetupValues = {
    kind_id: "",
    fields: {},
    unit_photo_id: "",
    label_photo_id: "",
    place: "new",
    new_place_label: "",
    new_install: false,
  };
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
    if (problem.clear) values[problem.clear] = "";
    const places = await recentPlaces(c.env.DB, me.personId);
    return c.html(
      <SetupForm uid={uid} kinds={kinds} places={places} values={values} timeZone={viewerTimeZone(c)} error={problem.message} />,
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
    newInstall: values.new_install,
  });
  if (thingId) return c.redirect(`/s/${thingId}`, 303);

  // The tag stopped being blank while this form was open, usually from a second press of Confirm.
  const tag = await getTag(c.env.DB, uid);
  return tag?.thing_id ? c.redirect(`/s/${tag.thing_id}`, 303) : notActive(c);
});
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
/* Setup shows a field only some kinds have once one of those kinds is chosen (spec section 8.2).
   A browser without :has shows every field, and the server keeps only the chosen kind's.
   ponytail: one line per kind. A new kind slug needs its own line here. */
form:has(option:checked) .only { display: none; }
form:has(option.k-furnace:checked) .for-furnace,
form:has(option.k-air_conditioner:checked) .for-air_conditioner,
form:has(option.k-heat_pump:checked) .for-heat_pump,
form:has(option.k-water_heater:checked) .for-water_heater,
form:has(option.k-boiler:checked) .for-boiler,
form:has(option.k-other:checked) .for-other { display: block; }
```

- [ ] **Step 4: Run every test and the type check**

Run: `npm test`
Expected: PASS, 233 tests.

Run: `npm run typecheck`
Expected: prints nothing after the command line and exits 0.

- [ ] **Step 5: Commit**

```bash
git add src/records/things.ts src/records/setup.tsx public/app.css test/setup.test.ts test/things.test.ts test/scenes.test.ts
git commit -m "Set up tags on kinds version 2, with per-kind fields and the new install box"
```

---

### Task 6: Next due, warranty registration and quick checks on the system page

Change recorded during execution (2026-11-28, final review): a test now checks that pressing "Mark registered" right after a tap records it as verified on site. The code blocks in this task show the code as first planned.

**Files:**
- Create: `src/records/due.ts`, `test/due.test.ts`
- Modify: `src/pages/format.ts`, `src/records/things.ts`, `src/records/system.tsx`, `src/access.ts`, `test/seed.ts`, `test/things.test.ts`, `test/system.test.ts`

**Interfaces:**
- Consumes: `KindDefinition` and `readDefinition` from Task 5, and the `logs_one_warranty_registered` index from Task 2.
- Produces, from `src/records/due.ts`: `addMonths(ms, months): number`, `ServiceFacts`, `nextDueAt(facts): number | null` and `warrantyDueAt(facts): number | null`. From `src/pages/format.ts`: `formatMonth(ms, timeZone): string`. `ThingRecord` gains the `KindDefinition` fields plus `installed_by: string | null`, `new_install: boolean`, `last_visit_at: number | null` and `registered_at: number | null`, so Phase 3b's home and provider pages can use the same functions. `LogEntry["type"]` gains `"warranty_registered"`. The route `POST /s/:thingId/registered`. In `test/seed.ts`: `OTHER_V2`, and `addThing` and `addProviderWithThing` take `kindId`, `newInstall` and `createdAt`.

- [ ] **Step 1: Write the failing tests**

```ts file=test/due.test.ts
import { describe, expect, it } from "vitest";
import { formatMonth } from "../src/pages/format";
import { addMonths, nextDueAt, warrantyDueAt, type ServiceFacts } from "../src/records/due";

const DAY = 86_400_000;
/** A moment in UTC, with a time of day so tests see that the time is kept. */
const at = (year: number, month: number, day: number) => Date.UTC(year, month - 1, day, 15, 30);
const facts: ServiceFacts = {
  service_every_months: 12,
  created_at: at(2026, 3, 10),
  last_visit_at: null,
  new_install: false,
  registered_at: null,
};

describe("addMonths", () => {
  it("keeps the day of the month and the time of day", () => {
    expect(addMonths(at(2026, 3, 10), 12)).toBe(at(2027, 3, 10));
  });

  it("uses the last day when the later month is shorter", () => {
    expect(addMonths(at(2026, 1, 31), 1)).toBe(at(2026, 2, 28));
    expect(addMonths(at(2028, 2, 29), 12)).toBe(at(2029, 2, 28));
  });

  it("crosses into the next year", () => {
    expect(addMonths(at(2026, 11, 30), 3)).toBe(at(2027, 2, 28));
  });
});

describe("nextDueAt (spec section 6)", () => {
  it("counts the interval from setup when there is no visit", () => {
    expect(nextDueAt(facts)).toBe(at(2027, 3, 10));
  });

  it("counts from the latest visit", () => {
    expect(nextDueAt({ ...facts, last_visit_at: at(2026, 9, 1) })).toBe(at(2027, 9, 1));
  });

  it("gives no due date for a kind without an interval", () => {
    expect(nextDueAt({ ...facts, service_every_months: null })).toBeNull();
  });
});

describe("warrantyDueAt (spec section 6)", () => {
  it("is 60 days after setup for a new install", () => {
    expect(warrantyDueAt({ ...facts, new_install: true })).toBe(facts.created_at + 60 * DAY);
  });

  it("is gone once the warranty is registered", () => {
    expect(warrantyDueAt({ ...facts, new_install: true, registered_at: at(2026, 4, 1) })).toBeNull();
  });

  it("does not apply to a system that is not a new install", () => {
    expect(warrantyDueAt(facts)).toBeNull();
  });
});

describe("formatMonth", () => {
  it("shows the month and year", () => {
    expect(formatMonth(at(2027, 10, 15), "UTC")).toBe("October 2027");
  });

  it("uses the viewer's time zone", () => {
    expect(formatMonth(Date.UTC(2027, 9, 1, 2), "America/Los_Angeles")).toBe("September 2027");
  });
});
```

```ts file=test/seed.ts
// Rows for tests, written straight to the database. Each call makes new, unique rows.

import { env } from "cloudflare:workers";
import { registerTag } from "../src/tags/registry";

let serial = 0;
const next = () => ++serial;

/** The furnace kind at version 1, seeded by migrations/0002_records.sql. */
export const FURNACE = "e339d82b-e00f-428a-b941-4aa1a474ffc2";
/** The furnace kind at version 2, seeded by migrations/0003_kinds_v2.sql. Setup offers this one. */
export const FURNACE_V2 = "bf37e7ff-35d4-4cb5-ae14-0936740a6d09";
/** The "Other" kind at version 2. It has no interval and no quick checks. */
export const OTHER_V2 = "50fdfc9a-20c5-4a33-a32d-77350c6853bb";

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

/**
 * A home with one system in the state setup leaves it: an active tag, a service grant and a setup log.
 * By default the system is a version 1 furnace set up now, and its setup entry has no new install
 * flag, as Phase 2 wrote it.
 */
export async function addThing(opts: {
  providerId: string;
  techId: string;
  ownerId?: string;
  labelPhoto?: boolean;
  kindId?: string;
  newInstall?: boolean;
  createdAt?: number;
}): Promise<SeededThing> {
  const now = opts.createdAt ?? Date.now();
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
    ).bind(thingId, placeId, opts.kindId ?? FURNACE, JSON.stringify(details), unitPhotoId, labelPhotoId, opts.providerId, opts.providerId, now),
    env.DB.prepare("UPDATE tags SET status = 'active', thing_id = ? WHERE uid = ?").bind(thingId, tagUid),
    env.DB.prepare(
      "INSERT INTO grants (id, thing_id, provider_id, scope, granted_by, created_at) VALUES (?, ?, ?, 'service', 'setup', ?)",
    ).bind(crypto.randomUUID(), thingId, opts.providerId, now),
    env.DB.prepare(
      `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, verified_on_site, created_at)
       VALUES (?, ?, 'setup', ?, ?, ?, 1, ?)`,
    ).bind(
      crypto.randomUUID(),
      thingId,
      opts.techId,
      opts.providerId,
      JSON.stringify({ tag_uid: tagUid, ...(opts.newInstall ? { new_install: true } : {}) }),
      now,
    ),
  ]);
  return { thingId, placeId, tagUid, unitPhotoId, labelPhotoId };
}

/** A provider, one of its techs, and a system that provider set up. */
export async function addProviderWithThing(
  thing: { kindId?: string; newInstall?: boolean; createdAt?: number } = {},
): Promise<SeededThing & { providerId: string; techId: string }> {
  const providerId = await addProvider();
  const tech = await addPerson({ id: providerId, role: "tech" });
  return { providerId, techId: tech.id, ...(await addThing({ providerId, techId: tech.id, ...thing })) };
}
```

```ts file=test/things.test.ts
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { accessFor } from "../src/access";
import { getThing, listKinds, logsFor, recentPlaces } from "../src/records/things";
import { FURNACE_V2, addPerson, addProvider, addProviderWithThing, addThing } from "./seed";

describe("listKinds", () => {
  it("lists the six kinds with their fields", async () => {
    const kinds = await listKinds(env.DB);
    expect(kinds.map((k) => k.name)).toEqual(["Furnace", "Air conditioner", "Heat pump", "Water heater", "Boiler", "Other"]);
    expect(kinds[0].fields[2]).toEqual({ key: "serial", label: "Serial number" });
  });

  it("offers version 2, with its filter size, interval, quick checks and gas line", async () => {
    const kinds = await listKinds(env.DB);
    const furnace = kinds.find((k) => k.slug === "furnace")!;
    expect(furnace.fields.map((f) => f.key)).toContain("filter_size");
    expect(furnace.service_every_months).toBe(12);
    expect(furnace.quick_checks).toHaveLength(4);
    expect(furnace.warning).toBe("If you smell gas, leave the home and call your gas company.");
    expect(kinds.find((k) => k.slug === "other")).toMatchObject({ service_every_months: null, quick_checks: [], warning: null });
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

  it("returns what next due, warranty and quick checks need, with version 1 leaving them empty", async () => {
    const seeded = await addProviderWithThing();
    expect(await getThing(env.DB, seeded.thingId)).toMatchObject({
      service_every_months: null,
      quick_checks: [],
      warning: null,
      installed_by: "Test Heating",
      new_install: false,
      last_visit_at: null,
      registered_at: null,
    });
  });

  it("reads the version 2 definition, the new install flag and the latest visit", async () => {
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2, newInstall: true });
    for (const at of [1_000, 2_000]) {
      await env.DB.prepare(
        `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, verified_on_site, created_at)
         VALUES (?, ?, 'visit', ?, ?, '{}', 0, ?)`,
      )
        .bind(crypto.randomUUID(), seeded.thingId, seeded.techId, seeded.providerId, at)
        .run();
    }
    const thing = await getThing(env.DB, seeded.thingId);
    expect(thing).toMatchObject({ service_every_months: 12, new_install: true, last_visit_at: 2_000, registered_at: null });
    expect(thing!.fields.map((f) => f.key)).toContain("filter_size");
    expect(thing!.quick_checks).toHaveLength(4);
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

```ts file=test/system.test.ts
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { formatDate, formatMonth } from "../src/pages/format";
import { addMonths } from "../src/records/due";
import { simulateTap } from "../src/tags/simulator";
import { BASE, Browser, signedInAs } from "./browser";
import { FURNACE_V2, OTHER_V2, addPerson, addPhoto, addProviderWithThing } from "./seed";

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
    expect(page).toContain("Maintained with Brownie by Test Heating.");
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
      expect(page).toContain("Maintained with Brownie by Test Heating.");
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
  it("ignores verified on site, tap time and provider sent in the form", async () => {
    const { thingId, techId, providerId } = await addProviderWithThing();
    const browser = await signedInAs(techId);
    await browser.post(`/s/${thingId}/logs`, {
      ...(await draft(browser, thingId, "Forged fields.")),
      verified_on_site: "1",
      tap_started_at: "1",
      author_provider_id: "someone-else",
    });
    const [log] = await visits(thingId);
    expect(log).toMatchObject({ verified_on_site: 0, tap_started_at: null, author_provider_id: providerId });
  });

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

const DAY = 86_400_000;
/** Tests and this computer show dates in UTC. */
const month = (ms: number) => formatMonth(ms, "UTC");
const date = (ms: number) => formatDate(ms, "UTC", false);

async function addVisit(thing: { thingId: string; techId: string; providerId: string }, at: number): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, verified_on_site, created_at)
     VALUES (?, ?, 'visit', ?, ?, '{"summary":"Tune-up"}', 0, ?)`,
  )
    .bind(crypto.randomUUID(), thing.thingId, thing.techId, thing.providerId, at)
    .run();
}

async function claimedBy(placeId: string): Promise<Browser> {
  const owner = await addPerson();
  await env.DB.prepare("UPDATE places SET owner_person_id = ? WHERE id = ?").bind(owner.id, placeId).run();
  return signedInAs(owner.id);
}

const pageFor = async (browser: Browser, thingId: string) => (await browser.get(`/s/${thingId}`)).text();

describe("next due (spec sections 6 and 13)", () => {
  it("counts 12 months from setup when there is no visit, for the provider and the owner", async () => {
    const setUpAt = Date.now() - 30 * DAY;
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2, createdAt: setUpAt });
    const line = `Next tune-up due: ${month(addMonths(setUpAt, 12))}`;
    expect(await pageFor(await signedInAs(seeded.techId), seeded.thingId)).toContain(line);
    expect(await pageFor(await claimedBy(seeded.placeId), seeded.thingId)).toContain(line);
    expect(await pageFor(new Browser(), seeded.thingId)).not.toContain("tune-up");
  });

  it("counts from the latest visit", async () => {
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2, createdAt: Date.now() - 300 * DAY });
    const visitedAt = Date.now() - 100 * DAY;
    await addVisit(seeded, Date.now() - 200 * DAY);
    await addVisit(seeded, visitedAt);
    expect(await pageFor(await signedInAs(seeded.techId), seeded.thingId)).toContain(`Next tune-up due: ${month(addMonths(visitedAt, 12))}`);
  });

  it("says when a tune-up date has passed", async () => {
    const setUpAt = Date.now() - 400 * DAY;
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2, createdAt: setUpAt });
    expect(await pageFor(await signedInAs(seeded.techId), seeded.thingId)).toContain(`Tune-up was due in ${month(addMonths(setUpAt, 12))}.`);
  });

  it("shows no due date for a kind without an interval, or for a system set up on version 1", async () => {
    for (const thing of [{ kindId: OTHER_V2 }, {}]) {
      const seeded = await addProviderWithThing(thing);
      const page = await pageFor(await signedInAs(seeded.techId), seeded.thingId);
      expect(page).not.toContain("tune-up");
      expect(page).not.toContain("Not working?");
    }
  });
});

describe("quick checks (spec section 8.4, step 5)", () => {
  it("shows a version 2 furnace's gas line and checks to the owner and the provider, not to a stranger", async () => {
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2 });
    for (const browser of [await signedInAs(seeded.techId), await claimedBy(seeded.placeId)]) {
      const page = await pageFor(browser, seeded.thingId);
      expect(page).toContain("Not working?");
      expect(page).toContain("If you smell gas, leave the home and call your gas company.");
      expect(page).toContain("Check that the furnace power switch is on.");
    }
    expect(await pageFor(new Browser(), seeded.thingId)).not.toContain("Not working?");
  });
});

describe("warranty registration (spec sections 8.6 and 13)", () => {
  const marks = async (thingId: string) =>
    (await env.DB.prepare("SELECT * FROM logs WHERE thing_id = ? AND type = 'warranty_registered'").bind(thingId).all<Record<string, unknown>>())
      .results;

  it("shows nothing for a system that is not a new install", async () => {
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2 });
    const page = await pageFor(await signedInAs(seeded.techId), seeded.thingId);
    expect(page).not.toContain("Installed by");
    expect(page).not.toContain("Warranty");
  });

  it("shows a new install's due date, and its provider marks it registered once", async () => {
    const setUpAt = Date.now() - 10 * DAY;
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2, newInstall: true, createdAt: setUpAt });
    const browser = await signedInAs(seeded.techId);
    const before = await pageFor(browser, seeded.thingId);
    expect(before).toContain(`Installed by Test Heating on ${date(setUpAt)}.`);
    expect(before).toContain(`Warranty registration due by ${date(setUpAt + 60 * DAY)}.`);
    expect(before).toContain("Most manufacturers need registration within 60 days for the full warranty.");
    expect(before).toContain(`action="/s/${seeded.thingId}/registered"`);

    const res = await browser.post(`/s/${seeded.thingId}/registered`, {});
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(`/s/${seeded.thingId}`);
    expect((await browser.post(`/s/${seeded.thingId}/registered`, {})).status).toBe(303);

    const rows = await marks(seeded.thingId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ author_person_id: seeded.techId, author_provider_id: seeded.providerId, verified_on_site: 0 });

    const after = await pageFor(browser, seeded.thingId);
    expect(after).toContain(`Warranty registered on ${date(rows[0].created_at as number)}.`);
    expect(after).toContain("Warranty registered</strong>");
    expect(after).not.toContain("Warranty registration due by");
    expect(after).not.toContain("/registered");
  });

  it("shows the owner the warranty lines but no button", async () => {
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2, newInstall: true });
    const page = await pageFor(await claimedBy(seeded.placeId), seeded.thingId);
    expect(page).toContain("Warranty registration due by");
    expect(page).not.toContain("/registered");
  });

  it("lets nobody else mark it, and writes nothing for a system that is not a new install", async () => {
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2, newInstall: true });
    const other = await addProviderWithThing();
    for (const browser of [new Browser(), await signedInAs(other.techId), await claimedBy(seeded.placeId)]) {
      expect((await browser.post(`/s/${seeded.thingId}/registered`, {})).status).toBe(403);
    }
    expect(await marks(seeded.thingId)).toHaveLength(0);

    const plain = await addProviderWithThing({ kindId: FURNACE_V2 });
    expect((await (await signedInAs(plain.techId)).post(`/s/${plain.thingId}/registered`, {})).status).toBe(303);
    expect(await marks(plain.thingId)).toHaveLength(0);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- test/due.test.ts test/things.test.ts test/system.test.ts`
Expected: FAIL. `test/due.test.ts` and `test/system.test.ts` cannot load `../src/records/due`, and the 2 new `getThing` tests fail because the record has no interval, warranty or visit facts.

- [ ] **Step 3: Write the implementation**

```ts file=src/records/due.ts
// Next due and warranty registration (spec section 6). Both are worked out from the history when a
// page needs them, and never stored.

const DAY = 86_400_000;
const WARRANTY_DAYS = 60;

/** The same day of the month, months later, in UTC. A day the later month lacks becomes its last day. */
export function addMonths(ms: number, months: number): number {
  const d = new Date(ms);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d.getTime();
}

/** What next due and warranty registration are worked out from. ThingRecord has these fields. */
export type ServiceFacts = {
  /** From the kind's definition. Null for a kind without an interval, and for every version 1 kind. */
  service_every_months: number | null;
  /** When the system was set up. Setup writes the system and its setup entry with the same time. */
  created_at: number;
  last_visit_at: number | null;
  new_install: boolean;
  registered_at: number | null;
};

/** The latest visit, or setup when there is none, plus the kind's interval. Null for a kind without one. */
export function nextDueAt(f: ServiceFacts): number | null {
  return f.service_every_months ? addMonths(f.last_visit_at ?? f.created_at, f.service_every_months) : null;
}

/** For a new install not yet registered, 60 days after setup. Otherwise null. */
export function warrantyDueAt(f: ServiceFacts): number | null {
  return f.new_install && f.registered_at === null ? f.created_at + WARRANTY_DAYS * DAY : null;
}
```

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

function format(ms: number, timeZone: string, options: Intl.DateTimeFormatOptions): string {
  try {
    return new Intl.DateTimeFormat("en-US", { ...options, timeZone }).format(ms);
  } catch {
    return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(ms);
  }
}

/** For example "Nov 26, 2026, 3:04 PM", or "Nov 26, 2026" without the time. */
export function formatDate(ms: number, timeZone: string, withTime = true): string {
  return format(ms, timeZone, withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" });
}

/** For example "October 2027". Next due dates show only the month and year (spec section 6). */
export function formatMonth(ms: number, timeZone: string): string {
  return format(ms, timeZone, { month: "long", year: "numeric" });
}
```

```ts file=src/records/things.ts
// Reading records: systems, their history, the kinds of system, and a tech's recent homes.

import type { Access } from "../access";

export type KindField = { key: string; label: string };

/** What a kind's definition holds (spec section 6). Version 1 has fields only. */
export type KindDefinition = {
  fields: KindField[];
  /** Months between tune-ups, or null for a kind without an interval. */
  service_every_months: number | null;
  /** Safe checks a homeowner can make before asking for service. */
  quick_checks: string[];
  /** A safety line shown above the checks, such as the gas warning. */
  warning: string | null;
};

export type Kind = { id: string; slug: string; name: string } & KindDefinition;

/** Reads a definition from the database, filling in what version 1 leaves out. */
export function readDefinition(json: string): KindDefinition {
  const d = JSON.parse(json);
  return {
    fields: d.fields,
    service_every_months: d.service_every_months ?? null,
    quick_checks: d.quick_checks ?? [],
    warning: d.warning ?? null,
  };
}

/** One system with everything its page and the access rules need. */
export type ThingRecord = KindDefinition & {
  id: string;
  name: string;
  details: Record<string, string>;
  unit_photo_id: string;
  label_photo_id: string | null;
  created_at: number;
  kind_name: string;
  place_id: string;
  place_label: string | null;
  owner_person_id: string | null;
  service_provider_name: string | null;
  tag_uid: string | null;
  grant_provider_ids: string[];
  /** The provider that set the system up. */
  installed_by: string | null;
  /** The setup entry says the equipment was installed on that visit. False for Phase 2 entries. */
  new_install: boolean;
  /** The latest visit by any provider, so next due is the same for everyone who may see it. */
  last_visit_at: number | null;
  registered_at: number | null;
};

export type VisitCard = { summary: string; work_done: string[]; parts: string[]; follow_up: string };

export type LogEntry = {
  id: string;
  type: "setup" | "visit" | "service_request" | "warranty_registered" | "correction";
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
  return results.map((k) => ({ id: k.id, slug: k.slug, name: k.name, ...readDefinition(k.definition) }));
}

export async function getThing(db: D1Database, id: string): Promise<ThingRecord | null> {
  const row = await db
    .prepare(
      `SELECT t.id, t.name, t.details, t.unit_photo_id, t.label_photo_id, t.created_at,
         k.name AS kind_name, k.definition,
         pl.id AS place_id, pl.label AS place_label, pl.owner_person_id,
         sp.name AS service_provider_name, cp.name AS installed_by,
         (SELECT uid FROM tags WHERE thing_id = t.id AND status = 'active') AS tag_uid,
         (SELECT json_group_array(provider_id) FROM grants WHERE thing_id = t.id AND revoked_at IS NULL) AS grants,
         (SELECT json_extract(card, '$.new_install') FROM logs WHERE thing_id = t.id AND type = 'setup') AS new_install,
         (SELECT max(created_at) FROM logs WHERE thing_id = t.id AND type = 'visit') AS last_visit_at,
         (SELECT created_at FROM logs WHERE thing_id = t.id AND type = 'warranty_registered') AS registered_at
       FROM things t
       JOIN kinds k ON k.id = t.kind_id
       JOIN places pl ON pl.id = t.place_id
       LEFT JOIN providers sp ON sp.id = t.service_provider_id
       LEFT JOIN providers cp ON cp.id = t.created_by_provider_id
       WHERE t.id = ?`,
    )
    .bind(id)
    .first<
      Omit<ThingRecord, "details" | keyof KindDefinition | "grant_provider_ids" | "new_install"> & {
        details: string;
        definition: string;
        grants: string;
        new_install: number | null;
      }
    >();
  if (!row) return null;
  const { definition, grants, details, new_install, ...rest } = row;
  return {
    ...rest,
    ...readDefinition(definition),
    details: JSON.parse(details),
    grant_provider_ids: JSON.parse(grants),
    new_install: new_install === 1,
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

In `src/access.ts`, replace:

```ts old=src/access.ts
  providerId: string | null;
  canLog: boolean;
```

with:

```ts new=src/access.ts
  providerId: string | null;
  /** May log a visit, and mark a new install's warranty registered (spec section 7, rows 5 and 6). */
  canLog: boolean;
```

```tsx file=src/records/system.tsx
// The system page and scene 2, the visit log (spec sections 8.3 and 9), without AI. The tech's note
// becomes a card the tech can edit, then confirms. Phase 4 adds the note-to-card AI step.

import { Hono } from "hono";
import type { Context } from "hono";
import { accessFor, type Access } from "../access";
import type { AppEnv } from "../env";
import { formatDate, formatMonth, viewerTimeZone } from "../pages/format";
import { APP_NAME, Layout } from "../pages/layout";
import { PhotoInput } from "../pages/photo-input";
import { signInLink } from "../signin/routes";
import { signedIn, type SignedIn } from "../signin/session";
import { readTapPass } from "../tags/pass";
import { nextDueAt, warrantyDueAt } from "./due";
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
  const title = {
    setup: "Tag placed",
    visit: "Visit",
    service_request: "Service request",
    warranty_registered: "Warranty registered",
    correction: "Correction",
  }[log.type];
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

/** Next due, and for a new install the install and warranty lines (spec sections 8.4 and 8.6). */
function ServiceLines(props: { thing: ThingRecord; access: Access; timeZone: string }) {
  const { thing, access, timeZone } = props;
  const due = nextDueAt(thing);
  const warrantyDue = warrantyDueAt(thing);
  return (
    <>
      {due === null ? null : due < Date.now() ? (
        <p class="warn">Tune-up was due in {formatMonth(due, timeZone)}.</p>
      ) : (
        <p>Next tune-up due: {formatMonth(due, timeZone)}</p>
      )}
      {thing.new_install ? (
        <p>
          Installed by {thing.installed_by ?? "its provider"} on {formatDate(thing.created_at, timeZone, false)}.
        </p>
      ) : null}
      {thing.registered_at !== null ? (
        <p class="ok">Warranty registered on {formatDate(thing.registered_at, timeZone, false)}.</p>
      ) : null}
      {warrantyDue !== null ? (
        <>
          <p class="warn">Warranty registration due by {formatDate(warrantyDue, timeZone, false)}.</p>
          <p class="hint">Most manufacturers need registration within 60 days for the full warranty.</p>
          {access.canLog ? (
            <form method="post" action={`/s/${thing.id}/registered`}>
              <button type="submit">Mark registered</button>
            </form>
          ) : null}
        </>
      ) : null}
    </>
  );
}

/** The kind's safety line and quick checks, for when something stops working (spec section 8.4, step 5). */
function NotWorking(props: { thing: ThingRecord }) {
  const { thing } = props;
  if (!thing.warning && thing.quick_checks.length === 0) return null;
  return (
    <>
      <h2>Not working?</h2>
      {thing.warning ? (
        <p class="warn">
          <strong>{thing.warning}</strong>
        </p>
      ) : null}
      {thing.quick_checks.length ? (
        <>
          <p>Try these first:</p>
          <ul>
            {thing.quick_checks.map((check) => (
              <li>{check}</li>
            ))}
          </ul>
        </>
      ) : null}
    </>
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
      <ServiceLines thing={thing} access={access} timeZone={props.timeZone} />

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

      <NotWorking thing={thing} />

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
  const existing = await c.env.DB.prepare("SELECT 1 FROM logs WHERE id = ? AND thing_id = ?").bind(draftId, thing.id).first();
  if (existing) return c.redirect(`/s/${thing.id}`, 303);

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

// Spec section 8.6: a member of a provider with a grant marks a new install's warranty registered,
// after registering it on the manufacturer's site. The database keeps one such entry per system,
// so a second press writes nothing.
systemRoutes.post("/s/:thingId/registered", async (c) => {
  const loaded = await load(c);
  if (!loaded) return notFound(c);
  const { thing, me, access } = loaded;
  if (!access.canLog || !me) return cannotLog(c, thing.id);

  if (thing.new_install) {
    await c.env.DB.prepare(
      `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, verified_on_site, created_at)
       VALUES (?, ?, 'warranty_registered', ?, ?, '{}', ?, ?)
       ON CONFLICT DO NOTHING`,
    )
      .bind(crypto.randomUUID(), thing.id, me.personId, access.providerId, access.verifiedOnSite ? 1 : 0, Date.now())
      .run();
  }
  return c.redirect(`/s/${thing.id}`, 303);
});
```

- [ ] **Step 4: Run every test and the type check**

Run: `npm test`
Expected: PASS, 255 tests.

Run: `npm run typecheck`
Expected: prints nothing after the command line and exits 0.

- [ ] **Step 5: Commit**

```bash
git add src/records/due.ts src/pages/format.ts src/records/things.ts src/records/system.tsx src/access.ts test/due.test.ts test/seed.ts test/things.test.ts test/system.test.ts
git commit -m "Show next due, warranty registration and quick checks on the system page"
```

---

### Task 7: Deploy, check on the iPhone, measure and record

This task changes things outside this computer. Each step that does so needs the founder's yes at the time. The founder runs the steps that involve their own email address, in their own terminal or on their phone.

**Files:**
- Modify: `README.md`, `docs/measurements.md`, `docs/superpowers/plans/2026-11-26-stage-0-roadmap.md`

- [ ] **Step 1: Check the demo database before changing it (read-only)**

```bash
npx wrangler d1 execute DB --env demo --remote --command "SELECT type, count(*) AS n FROM logs GROUP BY type"
npx wrangler d1 time-travel info DB --env demo
```

Expected: the first lists only `setup` and `visit`, so the one-registration rule can be added. The second prints a bookmark: a point the database can be restored to. Note it in the conversation. If any `warranty_registered` row shows up, stop and tell the founder.

- [ ] **Step 2: Apply the migration to the demo database (with the founder's yes)**

```bash
npx wrangler d1 migrations apply DB --env demo --remote
```

Expected: lists `0003_kinds_v2.sql`, asks for confirmation, and reports it applied. It runs as one transaction: if it fails, nothing changed, so report the error and stop.

- [ ] **Step 3: Deploy (with the founder's yes)**

```bash
npm run deploy:demo
```

Expected: prints `https://tap-demo.peter-hyung-cho.workers.dev`, and the binding list shows `env.EMAIL_FROM ("Brownie <onboarding@resend.dev>")`.

- [ ] **Step 4: The iPhone check (founder)**

On the computer, open the simulator at `/sim` on the demo address, press "New blank tag", then "Tap", so its QR code is on screen. Then on the iPhone, in Safari, not Private:

1. Record the iOS version from Settings, General, About.
2. Scan the QR code with the camera and open the link. Expected: "Set up this tag" and "Verified tap." If the phone is still signed in from Phase 2, that is expected.
3. In "What is it?", choose Water heater. Expected: no "Filter size" box. Choose Furnace. Expected: "Filter size" appears below "Year made".
4. Type a model and a filter size such as 16x25x1, take a photo of anything as the unit photo, keep "A new home" with a label, tick "This is a new install", and press "Confirm setup".
5. Expected on the system page: "Filter size" with what was typed, "Next tune-up due:" with next year's month, "Installed by Demo Heating & Air on" today, "Warranty registration due by" a date about 60 days away, a "Mark registered" button, and under "Not working?" the gas line in bold and four checks.
6. Press "Mark registered". Expected: "Warranty registered on" today, no button, and "Warranty registered" at the top of History.
7. Time a visit log with a practised hand. On the computer, press "Tap" again. Start a stopwatch, scan, dictate a short note with the keyboard's microphone, press "Make log card", then "Confirm". Stop the stopwatch. Record whether dictation worked and the seconds.
8. Sign out at `/signin`, then sign in again with the main address. Record whether the phone offered to fill in the emailed code above the keyboard.

An Android check is welcome if the borrowed phone is available, with the same steps.

- [ ] **Step 5: Read the log time from the database**

```bash
npx wrangler d1 execute DB --env demo --remote --command "SELECT (created_at - tap_started_at) / 1000.0 AS seconds FROM logs WHERE type = 'visit' AND tap_started_at IS NOT NULL ORDER BY created_at DESC LIMIT 3"
```

Expected: the newest row is the visit from step 4.7. This is the measure from spec section 14, from the tap to the press of Confirm.

- [ ] **Step 6: Measure processor time on the changed pages**

```bash
npx wrangler tail --env demo --format json
```

While it runs, repeat steps 4.2 to 4.6 once from the computer's browser with a new blank tag, then open the system page three more times. Record `cpuTime` for `GET /s/...`, `GET /setup/...`, `POST /setup/...`, `POST /photos` and `POST /s/.../registered`. Stop the tail with Ctrl+C.

- [ ] **Step 7: Record the results**

Add this section to the end of `docs/measurements.md`, filling every value from steps 4 to 6:

```markdown
## Phase 3a on the deployed demo

- Date measured:
- Deployed version:

### iPhone

| Check | Result |
|---|---|
| iOS version | |
| Filter size shown for Furnace, hidden for Water heater | |
| Next due, install and warranty lines after setup | |
| "Mark registered" replaced the due line | |
| Dictation into the note box | |
| Scan to Confirm, by stopwatch, in seconds | |
| Tap to Confirm, from the database, in seconds | |
| Offered to fill in the emailed code | |

### Processor time on the changed pages

| Route | Samples, in ms | Median | Highest |
|---|---|---|---|
| `GET /s/:thingId` | | | |
| `GET /setup/:uid` | | | |
| `POST /setup/:uid` | | | |
| `POST /photos` | | | |
| `POST /s/:thingId/registered` | | | |
```

- [ ] **Step 8: Update the README**

In `README.md`, replace:

```markdown old=README.md
# Home systems demo
```

with:

```markdown new=README.md
# Brownie
```

In `README.md`, replace:

```markdown old=README.md
Phase 3 adds a domain so anyone can receive them.
```

with:

```markdown new=README.md
Phase 3b adds the domain brownietag.com so anyone can receive them.
```

- [ ] **Step 9: Record Phase 3a in the roadmap**

In `docs/superpowers/plans/2026-11-26-stage-0-roadmap.md`, add a section after "Phase 2 status":

```markdown
## Phase 3a status

Done on <date> and merged into `main`. On the deployed demo a tech set up a tag as a new install, saw its next due date and warranty deadline, and marked it registered. Results are in [docs/measurements.md](../../measurements.md).
```

Then strike each note under "Notes carried into Phase 3" that this plan settled, with the plan's own words from "How this plan settles the notes carried into Phase 3", and add any new note the phone check raised.

- [ ] **Step 10: Commit**

```bash
git add README.md docs/measurements.md docs/superpowers/plans/2026-11-26-stage-0-roadmap.md
git commit -m "Record Phase 3a deployment, iPhone check and measurements"
```

---

## Finishing Phase 3a

When every task is done:

1. Run `npm test` and `npm run typecheck` one last time. Both must pass.
2. Ask for the final security review on Opus, covering the whole branch: the sign-in changes, ending sessions, capped reads, removing photos, the registration route and its access check, and the migration.
3. Use superpowers:finishing-a-development-branch to merge `phase-3a-tech-side` into `main`, explaining the merge to the founder in plain words. Then remove the worktree.
4. Tell the founder what they can now do on the deployed demo, and report the iPhone results and the measurements.
5. The next step is the detailed plan for Phase 3b. Before it starts, the founder buys brownietag.com at Cloudflare Registrar, then in Resend adds the domain `mail.brownietag.com` and presses "Sign in to Cloudflare" so Resend adds its DNS records itself.

## Spec coverage for this phase

| Spec section | Covered by |
|---|---|
| 6 kinds version 2: filter size on three kinds, `service_every_months`, `quick_checks`, the gas line, version 1 systems keep version 1 | Task 2, read in Tasks 5 and 6 |
| 6 next due, worked out and not stored, shown as month and year, none for a kind without an interval | Task 6 |
| 6 warranty registration due, worked out and not stored | Task 6 |
| 7 next due, install and warranty lines and quick checks for the owner and providers with a grant, not on the minimal card | Task 6 |
| 7 "Mark registered" for a provider with a grant, verified or not | Task 6 |
| 8.2 step 2, filter size typed by the tech and optional | Task 5 |
| 8.2 step 6, "This is a new install", off by default, recorded on the setup entry | Task 5 |
| 8.4 step 5, install and warranty lines, "Not working?" with the kind's quick checks | Task 6. "Request service" below them is Phase 3b |
| 8.6 warranty registration, at most one entry | Tasks 2 and 6 |
| 9 route `POST /s/:thingId/registered` | Task 6 |
| 11 photo size cap, exact limits in the database | Tasks 2 and 4 |
| 13 tests: next due, warranty, kinds version 2 | Tasks 2, 5 and 6 |
| 15 backward compatibility: additive migration, version 1 kinds kept | Task 2 |

Not in this phase, by design: the domain and email from it, the handoff QR and invites, claiming a home, the homeowner's home page, requesting service, the provider page and its due list, reminders and the stop link, `places.reminders_off_at` and the `invites` table. All are Phase 3b. AI and the demo data script are Phase 4.
