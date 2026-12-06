# Air Concepts Demo, Plan 1: Homeowner Side Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On the deployed demo at demo.trybrownie.com, a tech sets up a tag at a new home and types the homeowner's email, the homeowner claims the home from that email and sees their systems with the shop's logo, a Call button and "Request service", the shop gets the request by email, the office sees what is due in the next 60 days, and anyone else who taps sees the public card.

**Architecture:** The same single TypeScript program on Cloudflare Workers, with no new pieces and no new packages. One additive migration adds the invites table and a logo column. Each new page is its own small routes file beside the existing ones, and every page still asks the one access function what a person may see. Email keeps going out through Resend with one HTTPS request.

**Tech Stack:** TypeScript, Cloudflare Workers, Wrangler 4, Hono 4, D1, R2, Vitest 5 with `@cloudflare/vitest-plugin`, `uqr`. No new packages.

**Verified:** On 2026-12-04 every code block in Tasks 2 to 6, and the settings and README blocks of Task 7, was replayed in order on a throwaway copy of the Phase 3a branch, which is what `main` holds once Task 1 merges it. After each task `npm test` and `npm run typecheck` passed with the totals that task states, ending at 28 test files and 306 tests. Each task's new tests were also run before its code existed, and failed in the way its step says. Task 7's settings passed `npm run types`, the tests and a dry-run deploy. Two facts were checked against the vendors' documentation: a Cloudflare custom domain route with `workers_dev` kept on, and Resend's `Idempotency-Key` header. Not verified, because it can only happen on the real accounts: the migrations on the demo database, the deploys, the new address, Resend's check of the sending domain, and everything on a phone. Task 7 is where those are checked.

**Spec:** [Air Concepts demo design](../specs/2026-12-04-air-concepts-demo-design.md), section 4 steps 1 and 2, and sections 5, 10 and 12. That spec builds the homeowner side "as the Stage 0 spec describes", so the detail is in the [Stage 0 demo design](../specs/2026-11-26-stage-0-demo-design.md), sections 6, 7, 8.2 (step 8), 8.4, 8.5, 8.7 (step 1), 9, 11 and 13. Where this plan and a spec disagree, the spec wins and the plan must be corrected, except for the decisions listed under "Decisions this plan makes", which the founder approves with this plan.

**Roadmap:** [Stage 0 roadmap](2026-11-26-stage-0-roadmap.md), Phase 3b. Plan 2 of the demo (look and feel, demo data and reset, stickers and QR labels, weak signal, the label reader, the one-screen visit log, rehearsal and the night-before checklist) is written after this one is merged.

## Founder decisions (2026-12-04)

| Question | Decision |
|---|---|
| The demo spec and its 12 recommendations | **Approved as written.** |
| The meeting | **1 to 2 weeks out.** |
| NFC hardware | **None in hand.** Plain on-metal NFC stickers are ordered by the founder. They are plan 2's work |
| The label reader | **Built, last.** Plan 2 |
| This plan | **Approved on 2026-12-04,** after every model in the table below was raised one step. Run with subagents |
| The domain | **trybrownie.com**, already on Cloudflare with Google mail. The demo moves to `demo.trybrownie.com` and email comes from `mail.trybrownie.com`. The Stage 0 spec and the Phase 3a plan say brownietag.com. That name was not bought, and the permanent tag address must be decided again before the first real chip |

## Global Constraints

- **The founder reviews and steers and is new to git.** Explain each git command in one or two plain sentences the first time it is used in conversation with the founder.
- **No em dashes** in any text a user can see: page copy, error messages, emails.
- **Every message says what happened and what to do next, in plain words** (Stage 0 spec section 12).
- **Secrets and personal addresses never enter the conversation or the repository.** Never print, read back or commit `.dev.vars`, `TAG_MASTER_V0`, `ADMIN_TOKEN` or `RESEND_API_KEY`. The founder types their own email addresses in their own terminal and on their own phone.
- **Frozen.** Nothing in this plan may change tag link format version 1, key derivation version 1, the signature check, or the expected values in `test/cmac.test.ts`, `test/sun.test.ts` and `test/keys.test.ts`. Never edit `migrations/0001_tags.sql`, `migrations/0002_records.sql` or `migrations/0003_kinds_v2.sql`. A migration is never edited after it has been applied anywhere except a throwaway database.
- **No new packages.** Runtime dependencies stay `hono` and `uqr`.
- **Every task ends with `npm test` and `npm run typecheck` passing, then a commit.**
- **Outward-facing actions need the founder's yes at the time:** applying a migration to the demo database, deploying, changing DNS, paying for anything, and pushing to GitHub. Approval of this plan is not that yes.
- **If a tool rejects configuration given here** because its current version differs, follow the tool's error message and current documentation, make the smallest change that works, and record the change in this file in the same commit.
- **Test tag UIDs start with `FF`**, like every simulated tag. Real NXP chips start with `04`.
- **Tasks 2 to 7 run in a git worktree** at `.claude/worktrees/homeowner-side` on a branch named `homeowner-side`, created from `main` at the end of Task 1. Git already ignores `.claude/worktrees/`. A new worktree has no `node_modules`, so Task 1 ends with `npm ci` there. The tests need no secret file.
- Code blocks below that carry `file=...` are the complete contents of that file at that point in the plan. A block marked `old=path` followed by a block marked `new=path` replaces that exact text in that file once, or every copy of it when the `old` block also says `all`.

## Model per task

The first draft of this table used the cheapest model that does each job well. On 2026-12-04 the founder raised every row one step, so the demo's work is done by a stronger model than strictly needed.

| Work | Model |
|---|---|
| Tasks 2 to 6 (complete code given) | Sonnet |
| Tasks 1 and 7 (deploys and phone checks with the founder) | Opus, with the founder at each outward step |
| Review after each task, and any fix a review asks for | Opus |
| Final security review of the branch, before Task 7 deploys it | Fable |

## Decisions this plan makes

Each of these fills a gap in a spec or departs from it slightly. The founder approves them with this plan.

1. **Phase 3a's phone check and measurements are taken once, in this plan's Task 7.** Task 1 applies 3a's migration, deploys it, takes a five-minute look and merges. The Phase 3a plan's Task 7 asked for a full timed check first. Every page it would time changes again here, so timing it twice costs the founder an hour for numbers that are replaced within days.
2. **The handoff page has its own address, `/handoff/{token}`,** shown only to members of the provider that created the home. Reloading or going back never makes a second invite. The spec only says "the handoff page".
3. **Only a new home gets a handoff after setup.** Adding a system to a home that already exists goes straight to the system page, as today. Making a new invite cancels the earlier one, so a handoff on every setup would kill the link in an email sent five minutes before. The office page invites at any time.
4. **The "Homeowner's email" box sits with the new home's name** on the setup form, because both describe a new home. An address that is not an email address is refused before anything is saved.
5. **A cancelled invite is deleted.** Its link then reads "This link does not work", the same as a link that never existed.
6. **Claiming takes two presses for someone not yet signed in:** "This is my home", sign in with a code, then "This is my home" once more. A link that claimed a home merely by being opened could be set off by an email scanner or a crafted link.
7. **A member of the provider that created a home cannot claim it** (Stage 0 spec section 6). They are told to sign out and use the homeowner's address.
8. **"Request service" opens one small page:** an optional message and an optional phone number. The page says the owner's name and email will be shared. The spec says "confirm which contact details to share: name, email, and optionally phone". A request with no way to reply is useless, so name and email are not optional.
9. **The request email is sent before the entry is written.** If the email fails, the page says so and nothing is recorded, so the history never shows a request the shop did not get. Pressing Send twice sends one email, because both presses carry the same request number and Resend sends a number once. A new try after a failure is a new request.
10. **A service request records which provider it went to** inside its card. That provider sees the entry, as the spec's access rules require, although the owner wrote it.
11. **The Call button shows the number,** for example "Call (714) 555-0100". A provider without a phone number shows no button.
12. **A logo is a file in `public/brand/`,** committed to the repository, which is private. The provider's row holds only the file name. There is no upload screen. A name that is not a plain image file name is ignored.
13. **Every page tells search engines not to list it.** The demo spec asks this of the demo. Nothing on the production site belongs in a search engine either.
14. **The office page loads all of the provider's systems and works the due dates out in code.** That is right for hundreds of systems. The code says where to change it for thousands.
15. **Blocking someone's sign-in with wrong codes is not closed here.** The Phase 3a plan's decision 11 said this plan would close it before the domain is verified. It moves to pilot readiness, with the remaining rate limits the MVP spec already moved there. In the demo every phone is signed in the night before, and blocking needs someone who knows the addresses and keeps at it.
16. **The code still calls the public card's view `minimal`.** Renaming it would touch every access test for no change in behavior.
17. **The app's front page sends signed-in people to their own page:** the office page for a provider's member, the home page for an owner.
18. **Wording to confirm:** the public card's "Your home? Ask [provider] to send you an invite.", and the invite email's subject "[Provider] put a smart tag on your furnace".
19. **The request email quotes the last visit by the provider it goes to,** not a visit by anyone else. The pilot has one provider per home, so today these are the same visit.
20. **An invite that has run out reads as a dead link on the handoff page too.** The office page makes a new one with one press.
21. **Every email's sender name stays "Brownie",** with the provider named in the subject and the body. Open to challenge: "Air Concepts via Brownie" as the sender of invites would look more like the shop's own mail, for a few lines of code. It is left out because one sender name is simpler to verify before the meeting.
22. **The paid Cloudflare plan is bought in Task 7,** just before the deploy that needs it, not earlier. The README changes the Phase 3a plan asked for are also made once, in Task 7.

## Backward compatibility

- **Tag links and keys:** nothing in this plan touches link format version 1, key derivation version 1 or the signature check. Every tag link made so far keeps working.
- **Migration 0004 is additive.** It creates one table and adds one column that is empty for every existing provider. No existing row changes.
- **The old demo address keeps working.** `tap-demo.peter-hyung-cho.workers.dev` stays switched on beside `demo.trybrownie.com`, and Task 7 checks both.
- **Sign-in is per address.** A phone signed in on the old address signs in once more on the new one.
- **Setup changes where it lands** for a new home: the handoff page first, then the system page. Records are written exactly as before.
- **Email:** the sending address changes from Resend's test sender to `hello@mail.trybrownie.com`. Task 7 changes it only after Resend shows the domain as verified, because every sign-in code depends on it.
- **The demo database is disposable** (Stage 0 spec section 15). Nothing here is a permanent commitment.

## File Structure

| File | Responsibility |
|---|---|
| `migrations/0004_homeowner.sql` | New. The invites table and the provider logo column |
| `src/pages/brand.tsx` | New. A provider's logo or name, and the Call button |
| `src/records/invites.ts` | New. Making, finding and claiming invites, and the handoff wording |
| `src/records/handoff.tsx` | New. The invite action, the handoff page, the claim page, and the invite email |
| `src/records/home.tsx` | New. The homeowner's page |
| `src/records/request.tsx` | New. Request service: the form, the email, the entry |
| `src/records/provider.tsx` | New. The office page: the due list and the homes |
| `src/records/system.tsx` | The public card replaces the minimal card. The owner gets the logo, Call and Request service. A request shows in the history |
| `src/records/things.ts` | A system carries its provider's id, phone, logo and email. One shared query lists an owner's systems and a provider's systems. A provider sees requests sent to it |
| `src/records/setup.tsx` | The homeowner's email box, and the handoff after a new home |
| `src/email.ts` | An optional HTML body, a reply-to address, and a send-once key |
| `src/pages/layout.tsx` | A shared page for "you cannot do this", with a way back |
| `src/index.tsx` | Mounts the new routes, the front page's redirects, and the no-listing header |
| `src/access.ts` | `looksAfterHome`, which says whether a person's provider created a home, and a comment |
| `public/app.css` | The logo and the large buttons |
| `wrangler.jsonc`, `worker-configuration.d.ts` | The demo's own address and sender, in Task 7 |
| `public/brand/air-concepts.png` | The shop's logo, added in Task 7 if the founder has the file |
| `test/*.test.ts`, `test/browser.ts` | Tests for all of the above. Five test files are new |
| `README.md`, `docs/measurements.md`, the roadmap | The roadmap in Tasks 1 and 7. The README and measurements in Task 7 |

---

### Task 1: Put Phase 3a on the demo and merge it

This task changes things outside this computer. Each step that does so needs the founder's yes at the time. It writes no code. It runs in the existing worktree `.claude/worktrees/phase-3a-tech-side`.

**Files:**
- Modify: `docs/superpowers/plans/2026-11-26-stage-0-roadmap.md`

**Found when this task started, on 2026-12-04.** Step 1's read-only check showed that migration 0003 was already applied to the demo database on 2026-11-28, and that the demo was deployed that evening. No code on this branch has changed since, and the live demo's title and style sheet match this branch. So steps 2 and 3 were already done and were skipped. The database held 1 setup entry and 2 visits, and no warranty entry.

**Changed during execution.** The `homeowner-side` worktree in step 7 was made from this branch's head before the merge, not from `main` after it, so Tasks 2 to 6 could start while the founder took the look in step 4. It is the same code `main` holds once this branch is merged.

- [x] **Step 1: Check the demo database before changing it (read-only)**

```bash
npx wrangler d1 execute DB --env demo --remote --command "SELECT type, count(*) AS n FROM logs GROUP BY type"
npx wrangler d1 time-travel info DB --env demo
```

Expected: the first lists only `setup` and `visit`. The second prints a bookmark, which is a point the database can be restored to. Note it in the conversation. If any `warranty_registered` row shows up, stop and tell the founder.

- [x] **Step 2: Apply migration 0003 to the demo database (with the founder's yes)**

```bash
npx wrangler d1 migrations apply DB --env demo --remote
```

Expected: lists `0003_kinds_v2.sql`, asks for confirmation, and reports it applied. It runs as one transaction. If it fails, nothing changed, so report the error and stop.

- [x] **Step 3: Deploy (with the founder's yes)**

```bash
npm run deploy:demo
```

Expected: prints `https://tap-demo.peter-hyung-cho.workers.dev`.

- [x] **Step 4: A five-minute look (founder)**

On the computer, open `/sim` on the demo address, press "New blank tag", then "Tap". On the iPhone, scan the code, choose Furnace, type a filter size, take any photo as the unit photo, tick "This is a new install" and press "Confirm setup".

Expected on the system page: "Filter size", "Next tune-up due:", "Installed by", "Warranty registration due by", a "Mark registered" button and "Not working?". Press "Mark registered". Expected: "Warranty registered on" today.

If anything differs, stop and fix it on this branch before merging. Timing and processor measurements wait for Task 7 (decision 1).

- [x] **Step 5: Record it in the roadmap**

In `docs/superpowers/plans/2026-11-26-stage-0-roadmap.md`, add this section directly above `## Notes carried into Phase 2, settled`, with the date filled in:

```markdown
## Phase 3a status

Deployed on YYYY-MM-DD and merged into `main`. The founder checked a new install on the iPhone: filter size, next due, the warranty deadline with "Mark registered", and quick checks. Timing and processor measurements are taken with the homeowner side, in [its plan](2026-12-04-homeowner-side.md), Task 7.

The meeting with Air Concepts changed the order after Phase 3a. See the [Air Concepts demo spec](../specs/2026-12-04-air-concepts-demo-design.md): the homeowner side first, then look and feel, demo data, demo stickers, weak signal and the label reader.

```

```bash
git add docs/superpowers/plans/2026-11-26-stage-0-roadmap.md
git commit -m "Record Phase 3a on the demo and the order the Air Concepts demo sets"
```

- [x] **Step 6: Merge into `main` (with the founder's yes)**

Run from the main folder, `/Users/petercho/Documents/projects/brownie-nfc`. It has two uncommitted items of the founder's own, `docs/market-scan.md` and `docs/pilot-prospects-oc.csv`. Leave both as they are. The merge does not touch either file.

```bash
git -C /Users/petercho/Documents/projects/brownie-nfc merge --no-ff phase-3a-tech-side -m "Merge Phase 3a: tech side"
git -C /Users/petercho/Documents/projects/brownie-nfc log --oneline -1
```

Expected: the last line shows "Merge Phase 3a: tech side". If git reports a conflict, stop and tell the founder. Do not resolve it by discarding their files.

- [x] **Step 7: Start this plan's worktree**

```bash
cd /Users/petercho/Documents/projects/brownie-nfc
git worktree add .claude/worktrees/homeowner-side -b homeowner-side main
cd .claude/worktrees/homeowner-side
npm ci
npm test
```

Expected: `npm test` ends with 23 test files and 257 tests passed. Every later task runs in this folder.

---

### Task 2: The migration and the public card

Anyone who taps and is not the owner or the provider now sees the public card (Stage 0 spec section 7) in place of the minimal card.

**Files:**
- Create: `migrations/0004_homeowner.sql`, `src/pages/brand.tsx`, `test/public-card.test.ts`
- Modify: `src/records/things.ts`, `src/records/system.tsx`, `src/access.ts`, `src/index.tsx`, `public/app.css`, `test/home.test.ts`, `test/system.test.ts`

**Interfaces:**
- Consumes: `nextDueAt` from `src/records/due.ts`, `formatMonth` from `src/pages/format.ts`, `signInLink` from `src/signin/routes.tsx`.
- Produces:
  - `logoPath(logo: string | null): string | null`, `telLink(phone: string | null): string | null`, `ProviderHeader(props: { name: string | null; logo: string | null })` and `CallButton(props: { phone: string | null })` in `src/pages/brand.tsx`.
  - `ThingRecord` gains `service_provider_id`, `service_provider_phone` and `service_provider_logo`, each `string | null`.
  - The tables and column later tasks use: `invites` and `providers.logo`.
  - `DueLine(props: { thing: ThingRecord; timeZone: string })`, exported from `src/records/system.tsx`.
  - The stylesheet classes `brand` and `actions`.

- [x] **Step 1: Write the failing tests**

```ts file=test/public-card.test.ts
// Spec section 13, "Public card": what anyone sees who is not the owner or the provider.

import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { formatMonth } from "../src/pages/format";
import { addMonths } from "../src/records/due";
import { Browser } from "./browser";
import { FURNACE_V2, addPerson, addProvider, addThing } from "./seed";

const DAY = 86_400_000;

/** A new install furnace with a filter size, a label photo and one visit, set up 30 days ago. */
async function furnace(provider: { phone?: string; logo?: string } = {}) {
  const createdAt = Date.now() - 30 * DAY;
  const providerId = await addProvider();
  const tech = await addPerson({ id: providerId, role: "tech" });
  const seeded = await addThing({ providerId, techId: tech.id, kindId: FURNACE_V2, newInstall: true, labelPhoto: true, createdAt });
  await env.DB.batch([
    env.DB.prepare("UPDATE providers SET phone = ?, logo = ? WHERE id = ?").bind(provider.phone ?? null, provider.logo ?? null, providerId),
    env.DB.prepare("UPDATE things SET details = json_set(details, '$.filter_size', '16x25x1') WHERE id = ?").bind(seeded.thingId),
  ]);
  const page = async () => (await new Browser().get(`/s/${seeded.thingId}`)).text();
  return { ...seeded, providerId, techId: tech.id, createdAt, page };
}

describe("the public card (spec section 7)", () => {
  it("shows the call link, the kind, manufacturer, model, filter size, next due month and quick checks", async () => {
    const { page, createdAt } = await furnace({ phone: "(714) 555-0100" });
    const html = await page();
    expect(html).toContain('href="tel:7145550100"');
    expect(html).toContain("Call (714) 555-0100");
    expect(html).toContain("<h1>Furnace</h1>");
    expect(html).toContain("Maintained with Brownie by Test Heating.");
    expect(html).toContain("Carrier");
    expect(html).toContain("59SC5");
    expect(html).toContain("16x25x1");
    expect(html).toContain(`Next tune-up due: ${formatMonth(addMonths(createdAt, 12), "UTC")}`);
    expect(html).toContain("Not working?");
    expect(html).toContain("If you smell gas, leave the home and call your gas company.");
    expect(html).toContain("Your home? Ask Test Heating to send you an invite.");
    expect(html).toContain("Sign in");
  });

  it("never shows the serial number, year made, an entry, the label photo, the home or the install and warranty lines", async () => {
    const { page, thingId, techId, providerId, labelPhotoId } = await furnace();
    await env.DB.prepare(
      `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, raw_note, card, verified_on_site, created_at)
       VALUES (?, ?, 'visit', ?, ?, 'Replaced the igniter.', '{"summary":"Replaced the igniter."}', 1, ?)`,
    )
      .bind(crypto.randomUUID(), thingId, techId, providerId, Date.now() - DAY)
      .run();
    const html = await page();
    expect(html).not.toContain("SN-12345");
    expect(html).not.toContain("Serial number");
    expect(html).not.toContain("Year made");
    expect(html).not.toContain("Replaced the igniter.");
    expect(html).not.toContain("History");
    expect(html).not.toContain(labelPhotoId!);
    expect(html).not.toContain("12 Oak Street");
    expect(html).not.toContain("Installed by");
    expect(html).not.toContain("Warranty registration");
  });

  it("shows no call link without a phone number, and the provider's name as text without a logo", async () => {
    const html = await (await furnace()).page();
    expect(html).not.toContain("tel:");
    expect(html).toContain("<strong>Test Heating</strong>");
  });

  it("shows the provider's logo when it has one, and ignores a name that is not a plain image file", async () => {
    expect(await (await furnace({ logo: "air-concepts.png" })).page()).toContain('<img src="/brand/air-concepts.png" alt="Test Heating"/>');
    expect(await (await furnace({ logo: "../secret.png" })).page()).not.toContain("/brand/");
  });
});
```

In `test/home.test.ts`, replace:

```ts old=test/home.test.ts
    expect(res.headers.get("cache-control")).toBe("no-store");
```

with:

```ts new=test/home.test.ts
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
```

Three existing tests in `test/system.test.ts` say a stranger sees no due date and no quick checks. The public card shows both, so they change. Replace:

```ts old=test/system.test.ts
  it("row 1: shows a visitor who is not signed in the minimal card, by tap or QR", async () => {
```

with:

```ts new=test/system.test.ts
  it("row 1: shows a visitor who is not signed in the public card, by tap or QR", async () => {
```

Replace:

```ts old=test/system.test.ts
  it("row 7: shows a tech from another provider, or anyone else signed in, the minimal card", async () => {
```

with:

```ts new=test/system.test.ts
  it("row 7: shows a tech from another provider, or anyone else signed in, the public card", async () => {
```

Replace:

```ts old=test/system.test.ts
  it("counts 12 months from setup when there is no visit, for the provider and the owner", async () => {
```

with:

```ts new=test/system.test.ts
  it("counts 12 months from setup when there is no visit, for the provider, the owner and a stranger", async () => {
```

Replace:

```ts old=test/system.test.ts
    expect(await pageFor(new Browser(), seeded.thingId)).not.toContain("tune-up");
```

with:

```ts new=test/system.test.ts
    expect(await pageFor(new Browser(), seeded.thingId)).toContain(line);
```

Replace:

```ts old=test/system.test.ts
  it("shows a version 2 furnace's gas line and checks to the owner and the provider, not to a stranger", async () => {
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2 });
    for (const browser of [await signedInAs(seeded.techId), await claimedBy(seeded.placeId)]) {
```

with:

```ts new=test/system.test.ts
  it("shows a version 2 furnace's gas line and checks to the owner, the provider and a stranger", async () => {
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2 });
    for (const browser of [await signedInAs(seeded.techId), await claimedBy(seeded.placeId), new Browser()]) {
```

Replace:

```ts old=test/system.test.ts
      expect(page).toContain("Check that the furnace power switch is on.");
    }
    expect(await pageFor(new Browser(), seeded.thingId)).not.toContain("Not working?");
  });
```

with:

```ts new=test/system.test.ts
      expect(page).toContain("Check that the furnace power switch is on.");
    }
  });
```

- [x] **Step 2: Run the tests to see them fail**

Run: `npx vitest run test/public-card.test.ts test/home.test.ts test/system.test.ts`

Expected: all four public card tests fail with `no such column: logo`, the home page test fails because the `x-robots-tag` header is missing, and two system page tests fail because a stranger does not yet see the due line or the quick checks.

- [x] **Step 3: Add the migration**

```sql file=migrations/0004_homeowner.sql
-- The homeowner side (Stage 0 spec sections 6 and 8.4, Air Concepts demo spec section 5).
-- Additive only: one new table and one new column. No existing row changes.

-- One-time links a homeowner uses to claim a home. Only a hash of each link's token is stored.
CREATE TABLE invites (
  token_hash TEXT PRIMARY KEY,
  place_id TEXT NOT NULL REFERENCES places (id),
  created_by_person_id TEXT NOT NULL REFERENCES people (id),
  sent_to_email TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  claimed_by_person_id TEXT REFERENCES people (id),
  claimed_at INTEGER
);
CREATE INDEX invites_by_place ON invites (place_id);

-- A provider's logo: the name of a file in public/brand/. Without one, pages show the name as text.
ALTER TABLE providers ADD COLUMN logo TEXT;
```

- [x] **Step 4: Add the provider's look**

```tsx file=src/pages/brand.tsx
// A provider's own look on the pages a homeowner sees (Air Concepts demo spec, section 5).

const LOGO_FILE = /^[a-z0-9][a-z0-9_-]*\.(png|svg|jpg|jpeg|webp)$/;

/** Where a provider's logo is served from, or null. The name must be a plain file in public/brand/. */
export function logoPath(logo: string | null): string | null {
  return logo && LOGO_FILE.test(logo) ? `/brand/${logo}` : null;
}

/** A link that starts a phone call, or null when there is no usable number. */
export function telLink(phone: string | null): string | null {
  const digits = (phone ?? "").replace(/[^\d+]/g, "");
  return digits.length >= 7 ? `tel:${digits}` : null;
}

/** The provider's logo, or its name as text when it has none. */
export function ProviderHeader(props: { name: string | null; logo: string | null }) {
  const src = logoPath(props.logo);
  const name = props.name ?? "Your service provider";
  return <div class="brand">{src ? <img src={src} alt={name} /> : <strong>{name}</strong>}</div>;
}

/** A large tap-to-call button that shows the number. Nothing when the provider has no phone number. */
export function CallButton(props: { phone: string | null }) {
  const href = telLink(props.phone);
  return href ? (
    <a class="button" href={href}>
      Call {props.phone}
    </a>
  ) : null;
}
```

Add these lines to the end of `public/app.css`:

```css old=public/app.css
form:has(option.k-other:checked) .for-other { display: block; }
```

```css new=public/app.css
form:has(option.k-other:checked) .for-other { display: block; }
.brand { margin-bottom: 1rem; font-size: 1.2rem; }
.brand img { display: block; max-height: 3.5rem; max-width: 70%; }
.actions { display: grid; gap: 0.6rem; margin: 1rem 0; }
.actions:empty { display: none; }
.actions .button, .actions button { box-sizing: border-box; width: 100%; min-height: 48px; text-align: center; font-weight: 600; }
```

- [x] **Step 5: Give a system its provider's id, phone and logo**

In `src/records/things.ts`, replace:

```ts old=src/records/things.ts
  service_provider_name: string | null;
  tag_uid: string | null;
```

with:

```ts new=src/records/things.ts
  /** The provider that holds the service button. */
  service_provider_id: string | null;
  service_provider_name: string | null;
  /** For the Call button and the logo on the public card and the owner's pages. */
  service_provider_phone: string | null;
  service_provider_logo: string | null;
  tag_uid: string | null;
```

and replace:

```ts old=src/records/things.ts
         sp.name AS service_provider_name, cp.name AS installed_by,
```

with:

```ts new=src/records/things.ts
         t.service_provider_id, sp.name AS service_provider_name, sp.phone AS service_provider_phone,
         sp.logo AS service_provider_logo, cp.name AS installed_by,
```

- [x] **Step 6: Draw the public card**

In `src/records/system.tsx`, replace:

```tsx old=src/records/system.tsx
import { APP_NAME, Layout } from "../pages/layout";
import { PhotoInput } from "../pages/photo-input";
```

with:

```tsx new=src/records/system.tsx
import { CallButton, ProviderHeader } from "../pages/brand";
import { APP_NAME, Layout } from "../pages/layout";
import { PhotoInput } from "../pages/photo-input";
```

Replace the whole `MinimalCard` function:

```tsx old=src/records/system.tsx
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
```

with:

```tsx new=src/records/system.tsx
/** The details anyone may see (spec section 7). A field added to a kind later stays private until it is added here. */
const PUBLIC_FIELDS = ["manufacturer", "model", "filter_size"];

/** When the next tune-up is due, or that it is overdue. Nothing for a kind without an interval. */
export function DueLine(props: { thing: ThingRecord; timeZone: string }) {
  const due = nextDueAt(props.thing);
  if (due === null) return null;
  return due < Date.now() ? (
    <p class="warn">Tune-up was due in {formatMonth(due, props.timeZone)}.</p>
  ) : (
    <p>Next tune-up due: {formatMonth(due, props.timeZone)}</p>
  );
}

/** What anyone sees who is not the owner and not a member of a provider with a grant (spec section 7). */
function PublicCard(props: { thing: ThingRecord; me: SignedIn | null; timeZone: string }) {
  const { thing } = props;
  const provider = thing.service_provider_name ?? "its service provider";
  const fields = thing.fields.filter((field) => PUBLIC_FIELDS.includes(field.key) && thing.details[field.key]);
  return (
    <Layout title={thing.name}>
      <ProviderHeader name={thing.service_provider_name} logo={thing.service_provider_logo} />
      <h1>{thing.name}</h1>
      <img class="unit" src={`/photo/${thing.unit_photo_id}`} alt={`The ${thing.kind_name.toLowerCase()}`} />
      <div class="actions">
        <CallButton phone={thing.service_provider_phone} />
      </div>
      {fields.length ? (
        <table>
          <tbody>
            {fields.map((field) => (
              <tr>
                <th>{field.label}</th>
                <td>{thing.details[field.key]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      <DueLine thing={thing} timeZone={props.timeZone} />
      <NotWorking thing={thing} />
      <p>Your home? Ask {provider} to send you an invite.</p>
      {props.me ? null : (
        <p>
          <a class="button" href={signInLink(`/s/${thing.id}`)}>
            Sign in
          </a>
        </p>
      )}
      <p class="hint">
        Maintained with {APP_NAME} by {provider}.
      </p>
    </Layout>
  );
}
```

Replace:

```tsx old=src/records/system.tsx
  const due = nextDueAt(thing);
  const warrantyDue = warrantyDueAt(thing);
  return (
    <>
      {due === null ? null : due < Date.now() ? (
        <p class="warn">Tune-up was due in {formatMonth(due, timeZone)}.</p>
      ) : (
        <p>Next tune-up due: {formatMonth(due, timeZone)}</p>
      )}
```

with:

```tsx new=src/records/system.tsx
  const warrantyDue = warrantyDueAt(thing);
  return (
    <>
      <DueLine thing={thing} timeZone={timeZone} />
```

and replace:

```tsx old=src/records/system.tsx
  if (access.view === "minimal") return c.html(<MinimalCard thing={thing} me={me} />);
```

with:

```tsx new=src/records/system.tsx
  if (access.view === "minimal") return c.html(<PublicCard thing={thing} me={me} timeZone={viewerTimeZone(c)} />);
```

In `src/access.ts`, replace:

```ts old=src/access.ts
   * minimal:          the stranger card: unit photo and "Maintained with [app] by [provider]"
```

with:

```ts new=src/access.ts
   * minimal:          the public card (spec section 7). The name is from before 2026-11-28
```

- [x] **Step 7: Tell search engines not to list any page**

In `src/index.tsx`, replace:

```tsx old=src/index.tsx
  c.header("Cache-Control", "no-store");
```

with:

```tsx new=src/index.tsx
  c.header("Cache-Control", "no-store");
  // Nothing here belongs in a search engine: pages are personal, and the demo shows sample data.
  c.header("X-Robots-Tag", "noindex");
```

- [x] **Step 8: Run everything**

Run: `npm test && npm run typecheck`

Expected: 24 test files and 261 tests passed, and the type check prints no errors.

- [x] **Step 9: Commit**

```bash
git add migrations/0004_homeowner.sql src/pages/brand.tsx src/records/things.ts src/records/system.tsx src/access.ts src/index.tsx public/app.css test/public-card.test.ts test/home.test.ts test/system.test.ts
git commit -m "Add the public card, with the provider's logo and a Call button"
```

---

### Task 3: The homeowner's pages

The owner of a home gets a page listing their systems (Stage 0 spec section 8.4, step 4), and their system page leads with the provider's logo and has the Call button. Tests make an owner directly in the database. Claiming arrives in Task 4.

**Files:**
- Create: `src/records/home.tsx`, `test/owner-pages.test.ts`
- Modify: `src/records/things.ts`, `src/records/system.tsx`, `src/index.tsx`

**Interfaces:**
- Consumes: `ProviderHeader` and `CallButton` from `src/pages/brand.tsx`, and `DueLine` from `src/records/system.tsx`, all from Task 2.
- Produces:
  - `thingsOwnedBy(db: D1Database, personId: string): Promise<ThingRecord[]>` in `src/records/things.ts`, and the shared query text `SELECT_THINGS` with the row reader `toThing`, which Task 6 reuses.
  - `homeRoutes` with `GET /home`.
  - The front page sends a signed-in person to `/home`.

- [x] **Step 1: Write the failing tests**

```ts file=test/owner-pages.test.ts
// Spec section 8.4, steps 4 and 5: what the owner of a home sees.

import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { formatDate, formatMonth } from "../src/pages/format";
import { addMonths } from "../src/records/due";
import { Browser, signedInAs } from "./browser";
import { FURNACE_V2, addPerson, addProvider, addThing } from "./seed";

const DAY = 86_400_000;

/** A provider with a phone number, its tech, and a home with one furnace that the owner has claimed. */
async function ownedHome(owner?: { id: string; email: string }) {
  const providerId = await addProvider();
  await env.DB.prepare("UPDATE providers SET phone = '(714) 555-0100' WHERE id = ?").bind(providerId).run();
  const tech = await addPerson({ id: providerId, role: "tech" });
  owner ??= await addPerson();
  const thing = await addThing({ providerId, techId: tech.id, ownerId: owner.id, kindId: FURNACE_V2, createdAt: Date.now() - 200 * DAY });
  return { providerId, techId: tech.id, owner, ...thing };
}

async function addVisit(home: { thingId: string; techId: string; providerId: string }, at: number): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, verified_on_site, created_at)
     VALUES (?, ?, 'visit', ?, ?, '{"summary":"Annual service"}', 1, ?)`,
  )
    .bind(crypto.randomUUID(), home.thingId, home.techId, home.providerId, at)
    .run();
}

describe("the homeowner's page (spec section 8.4, step 4)", () => {
  it("sends a visitor who is not signed in to sign in", async () => {
    const res = await new Browser().get("/home");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/signin?next=%2Fhome");
  });

  it("shows one card per system in the owner's homes: model, last visit, next due and provider", async () => {
    const first = await ownedHome();
    const second = await ownedHome(first.owner);
    const someoneElses = await ownedHome();
    const visitedAt = Date.now() - 30 * DAY;
    await addVisit(first, visitedAt);

    const page = await (await (await signedInAs(first.owner.id)).get("/home")).text();
    expect(page).toContain(`href="/s/${first.thingId}"`);
    expect(page).toContain(`href="/s/${second.thingId}"`);
    expect(page).not.toContain(someoneElses.thingId);
    expect(page).toContain("12 Oak Street");
    expect(page).toContain("Carrier 59SC5");
    expect(page).toContain(`Last visit: ${formatDate(visitedAt, "UTC", false)}`);
    expect(page).toContain(`Next tune-up due: ${formatMonth(addMonths(visitedAt, 12), "UTC")}`);
    expect(page).toContain("No visits yet.");
    expect(page).toContain("Looked after by Test Heating.");
    expect(page).toContain("Maintained with Brownie");
  });

  it("leads with the provider when every system has the same one", async () => {
    const home = await ownedHome();
    const page = await (await (await signedInAs(home.owner.id)).get("/home")).text();
    expect(page).toContain('<div class="brand"><strong>Test Heating</strong></div>');
  });

  it("says so when no home is linked yet", async () => {
    const person = await addPerson();
    const page = await (await (await signedInAs(person.id)).get("/home")).text();
    expect(page).toContain(`No home is linked to ${person.email} yet.`);
    expect(page).toContain("Ask your service provider to send you an invite.");
  });
});

describe("the owner's system page (spec section 8.4, step 5)", () => {
  it("leads with the provider, and has the Call button and the way back to their systems", async () => {
    const home = await ownedHome();
    const page = await (await (await signedInAs(home.owner.id)).get(`/s/${home.thingId}`)).text();
    expect(page).toContain('<div class="brand"><strong>Test Heating</strong></div>');
    expect(page).toContain('href="tel:7145550100"');
    expect(page).toContain("Call (714) 555-0100");
    expect(page).toContain('<a href="/home">All your systems</a>');
    expect(page).toContain("Maintained with Brownie");
    expect(page).toContain("History");
  });

  it("gives the provider's tech none of that", async () => {
    const home = await ownedHome();
    const page = await (await (await signedInAs(home.techId)).get(`/s/${home.thingId}`)).text();
    expect(page).not.toContain('class="brand"');
    expect(page).not.toContain("tel:");
    expect(page).not.toContain('href="/home"');
  });
});

describe("the front page", () => {
  it("sends a signed-in person to their systems, and offers sign-in to anyone else", async () => {
    const person = await addPerson();
    const res = await (await signedInAs(person.id)).get("/");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/home");
    expect(await (await new Browser().get("/")).text()).toContain('href="/signin?next=%2F"');
  });
});
```

- [x] **Step 2: Run the tests to see them fail**

Run: `npx vitest run test/owner-pages.test.ts`

Expected: six of the seven tests fail. `/home` answers 404, the owner's page has no `brand` block, and the front page does not redirect. The test about the tech's page passes already, and must keep passing.

- [x] **Step 3: Read many systems with one query**

In `src/records/things.ts`, replace the whole `getThing` function:

```ts old=src/records/things.ts
export async function getThing(db: D1Database, id: string): Promise<ThingRecord | null> {
  const row = await db
    .prepare(
      `SELECT t.id, t.name, t.details, t.unit_photo_id, t.label_photo_id, t.created_at,
         k.name AS kind_name, k.definition,
         pl.id AS place_id, pl.label AS place_label, pl.owner_person_id,
         t.service_provider_id, sp.name AS service_provider_name, sp.phone AS service_provider_phone,
         sp.logo AS service_provider_logo, cp.name AS installed_by,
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
```

with:

```ts new=src/records/things.ts
type ThingRow = Omit<ThingRecord, "details" | keyof KindDefinition | "grant_provider_ids" | "new_install"> & {
  details: string;
  definition: string;
  grants: string;
  new_install: number | null;
};

/** Reads whole systems. Each caller adds the WHERE clause that picks which ones. */
export const SELECT_THINGS = `SELECT t.id, t.name, t.details, t.unit_photo_id, t.label_photo_id, t.created_at,
    k.name AS kind_name, k.definition,
    pl.id AS place_id, pl.label AS place_label, pl.owner_person_id,
    t.service_provider_id, sp.name AS service_provider_name, sp.phone AS service_provider_phone,
    sp.logo AS service_provider_logo, cp.name AS installed_by,
    (SELECT uid FROM tags WHERE thing_id = t.id AND status = 'active') AS tag_uid,
    (SELECT json_group_array(provider_id) FROM grants WHERE thing_id = t.id AND revoked_at IS NULL) AS grants,
    (SELECT json_extract(card, '$.new_install') FROM logs WHERE thing_id = t.id AND type = 'setup') AS new_install,
    (SELECT max(created_at) FROM logs WHERE thing_id = t.id AND type = 'visit') AS last_visit_at,
    (SELECT created_at FROM logs WHERE thing_id = t.id AND type = 'warranty_registered') AS registered_at
  FROM things t
  JOIN kinds k ON k.id = t.kind_id
  JOIN places pl ON pl.id = t.place_id
  LEFT JOIN providers sp ON sp.id = t.service_provider_id
  LEFT JOIN providers cp ON cp.id = t.created_by_provider_id`;

export function toThing(row: ThingRow): ThingRecord {
  const { definition, grants, details, new_install, ...rest } = row;
  return {
    ...rest,
    ...readDefinition(definition),
    details: JSON.parse(details),
    grant_provider_ids: JSON.parse(grants),
    new_install: new_install === 1,
  };
}

export async function getThing(db: D1Database, id: string): Promise<ThingRecord | null> {
  const row = await db.prepare(`${SELECT_THINGS} WHERE t.id = ?`).bind(id).first<ThingRow>();
  return row ? toThing(row) : null;
}

/** Every system in the homes this person owns, home by home, in the order they were set up. */
export async function thingsOwnedBy(db: D1Database, personId: string): Promise<ThingRecord[]> {
  const { results } = await db
    .prepare(`${SELECT_THINGS} WHERE pl.owner_person_id = ? ORDER BY pl.created_at, pl.rowid, t.created_at, t.rowid`)
    .bind(personId)
    .all<ThingRow>();
  return results.map(toThing);
}
```

- [x] **Step 4: Add the homeowner's page**

```tsx file=src/records/home.tsx
// The homeowner's page (spec section 8.4, step 4): one card per system in the homes they own.

import { Hono } from "hono";
import { accessFor } from "../access";
import type { AppEnv } from "../env";
import { ProviderHeader } from "../pages/brand";
import { formatDate, viewerTimeZone } from "../pages/format";
import { APP_NAME, Layout } from "../pages/layout";
import { signInLink } from "../signin/routes";
import { signedIn } from "../signin/session";
import { DueLine } from "./system";
import { thingsOwnedBy, type ThingRecord } from "./things";

export const homeRoutes = new Hono<AppEnv>();

function SystemCard(props: { thing: ThingRecord; timeZone: string }) {
  const { thing, timeZone } = props;
  const model = [thing.details.manufacturer, thing.details.model].filter(Boolean).join(" ");
  return (
    <div class="entry">
      <h3>
        <a href={`/s/${thing.id}`}>{thing.name}</a>
      </h3>
      <a href={`/s/${thing.id}`}>
        <img class="unit" src={`/photo/${thing.unit_photo_id}`} alt={`The ${thing.kind_name.toLowerCase()}`} />
      </a>
      {model ? <p>{model}</p> : null}
      <p>{thing.last_visit_at ? `Last visit: ${formatDate(thing.last_visit_at, timeZone, false)}` : "No visits yet."}</p>
      <DueLine thing={thing} timeZone={timeZone} />
      {thing.service_provider_name ? <p>Looked after by {thing.service_provider_name}.</p> : null}
    </div>
  );
}

homeRoutes.get("/home", async (c) => {
  const me = await signedIn(c);
  if (!me) return c.redirect(signInLink("/home"), 302);

  // The query picks this person's homes. The access rules still have the last word.
  const things = (await thingsOwnedBy(c.env.DB, me.personId)).filter((thing) => accessFor(me, { thing }, null).view === "owner");
  const timeZone = viewerTimeZone(c);
  // The logo leads the page only when one provider looks after everything on it.
  const oneProvider = new Set(things.map((thing) => thing.service_provider_id)).size === 1 ? things[0] : null;

  return c.html(
    <Layout title="Your systems">
      {oneProvider ? <ProviderHeader name={oneProvider.service_provider_name} logo={oneProvider.service_provider_logo} /> : null}
      <h1>Your systems</h1>
      {things.length === 0 ? <p>No home is linked to {me.email} yet. Ask your service provider to send you an invite.</p> : null}
      {things.map((thing, i) => (
        <>
          {thing.place_id !== things[i - 1]?.place_id ? <h2>{thing.place_label || "Your home"}</h2> : null}
          <SystemCard thing={thing} timeZone={timeZone} />
        </>
      ))}
      <p class="hint">
        Signed in as {me.email}. <a href={signInLink("/home")}>Sign out</a>
      </p>
      <p class="hint">Maintained with {APP_NAME}</p>
    </Layout>,
  );
});
```

- [x] **Step 5: Lead the owner's system page with the provider**

In `src/records/system.tsx`, replace:

```tsx old=src/records/system.tsx
    <Layout title={thing.name}>
      <h1>{thing.name}</h1>
      <p>{thing.place_label || "Home without a label"}</p>
```

with:

```tsx new=src/records/system.tsx
    <Layout title={thing.name}>
      {access.view === "owner" ? <ProviderHeader name={thing.service_provider_name} logo={thing.service_provider_logo} /> : null}
      <h1>{thing.name}</h1>
      <p>{thing.place_label || "Home without a label"}</p>
```

Replace:

```tsx old=src/records/system.tsx
      <NotWorking thing={thing} />

      <h2>History</h2>
      {props.logs.map((log) => (
        <Entry log={log} timeZone={props.timeZone} />
      ))}
```

with:

```tsx new=src/records/system.tsx
      <NotWorking thing={thing} />
      {access.view === "owner" ? (
        <div class="actions">
          <CallButton phone={thing.service_provider_phone} />
        </div>
      ) : null}

      <h2>History</h2>
      {props.logs.map((log) => (
        <Entry log={log} timeZone={props.timeZone} />
      ))}
      {access.view === "owner" ? (
        <>
          <p>
            <a href="/home">All your systems</a>
          </p>
          <p class="hint">Maintained with {APP_NAME}</p>
        </>
      ) : null}
```

- [x] **Step 6: Mount the page and send signed-in people to it**

In `src/index.tsx`, replace:

```tsx old=src/index.tsx
import { photoRoutes } from "./records/photos";
import { setupRoutes } from "./records/setup";
import { systemRoutes } from "./records/system";
import { signinRoutes } from "./signin/routes";
```

with:

```tsx new=src/index.tsx
import { homeRoutes } from "./records/home";
import { photoRoutes } from "./records/photos";
import { setupRoutes } from "./records/setup";
import { systemRoutes } from "./records/system";
import { signInLink, signinRoutes } from "./signin/routes";
import { signedIn } from "./signin/session";
```

Replace:

```tsx old=src/index.tsx
app.get("/", (c) =>
  c.html(
    <Layout title={APP_NAME}>
      <h1>{APP_NAME}</h1>
      <p>Tap a tag or scan its code to open a system.</p>
    </Layout>,
  ),
);
```

with:

```tsx new=src/index.tsx
app.get("/", async (c) => {
  // A signed-in person goes to their own page.
  if (await signedIn(c)) return c.redirect("/home", 302);
  return c.html(
    <Layout title={APP_NAME}>
      <h1>{APP_NAME}</h1>
      <p>Tap a tag or scan its code to open a system.</p>
      <p>
        <a class="button" href={signInLink("/")}>
          Sign in
        </a>
      </p>
    </Layout>,
  );
});
```

Replace:

```tsx old=src/index.tsx
app.route("/", systemRoutes);
```

with:

```tsx new=src/index.tsx
app.route("/", systemRoutes);
app.route("/", homeRoutes);
```

- [x] **Step 7: Run everything**

Run: `npm test && npm run typecheck`

Expected: 25 test files and 268 tests passed, and the type check prints no errors.

- [x] **Step 8: Commit**

```bash
git add src/records/home.tsx src/records/things.ts src/records/system.tsx src/index.tsx test/owner-pages.test.ts
git commit -m "Add the homeowner's page, and lead the owner's system page with the provider"
```

---

### Task 4: The invite, the handoff page and claiming a home

**Changed during execution (2026-12-04).** The task review found that the "cannot be sent" tests here and in Task 5 trusted the test environment to hold no email key. A folder with a real key in `.dev.vars` could then have sent a real email from a test. Both tests now pass `RESEND_API_KEY: undefined` themselves. This is a small hardening fix, made without asking under the founder's standing rule, and listed in the final report.

After setting up a tag at a new home, the tech lands on the handoff page: a one-time code for the homeowner to scan, emailed too when the tech typed their address (Stage 0 spec sections 8.2 step 8 and 8.4, demo spec section 5). The homeowner opens the link, presses "This is my home", signs in, and owns the home.

**Files:**
- Create: `src/records/invites.ts`, `src/records/handoff.tsx`, `test/handoff.test.ts`
- Modify: `src/access.ts`, `src/email.ts`, `src/pages/layout.tsx`, `src/records/setup.tsx`, `src/index.tsx`, `test/browser.ts`, `test/access.test.ts`, `test/email.test.ts`, `test/setup.test.ts`, `test/scenes.test.ts`

**Interfaces:**
- Consumes: the `invites` table and `providers.logo` from Task 2, `ProviderHeader` and `logoPath` from `src/pages/brand.tsx`, and `GET /home` from Task 3.
- Produces:
  - `looksAfterHome(viewer: Viewer, home: { created_by_provider_id: string }): boolean` in `src/access.ts`.
  - `Email` gains optional `html` and `replyTo`.
  - `Stopped(props: { title: string; children?: Child })` in `src/pages/layout.tsx`: a short page with a heading, a message and a way back to the front page.
  - In `src/records/invites.ts`: `createInvite(db, placeId, personId): Promise<string>`, `findInvite(db, token): Promise<Invite | null>`, `inviteProblem(invite): "used" | "expired" | null`, `claimInvite(db, invite, personId): Promise<boolean>`, `markInviteSent(db, tokenHash, email)`, `tagsOnYour(kinds: string[]): string`, `giftWording(kinds: string[]): string`, and the constant `INVITE_DAYS`.
  - In `src/records/handoff.tsx`: `startHandoff(c, placeId, personId, email: string | null): Promise<string>`, which returns the handoff page's address, and `handoffRoutes` with `POST /places/:id/invite`, `GET /handoff/:token`, `POST /handoff/:token/email`, `GET /claim/:token` and `POST /claim/:token`.
  - `emailsTo(logSpy, to)` in `test/browser.ts`, for reading printed emails in tests.

- [x] **Step 1: Write the failing tests**

Add a helper to the end of `test/browser.ts`. Replace:

```ts old=test/browser.ts
  throw new Error(`no email was printed for ${to}`);
}
```

with:

```ts new=test/browser.ts
  throw new Error(`no email was printed for ${to}`);
}

export type PrintedEmail = { to: string; subject: string; text: string; html?: string; replyTo?: string };

/** Every email printed for this address, newest first. Needs a spy on console.log. */
export function emailsTo(logSpy: MockInstance, to: string): PrintedEmail[] {
  const found: PrintedEmail[] = [];
  for (const [line] of [...logSpy.mock.calls].reverse()) {
    try {
      const email = JSON.parse(String(line));
      if (email.event === "email" && email.to === to) found.push(email);
    } catch {
      // Not an email line.
    }
  }
  return found;
}
```

```ts file=test/handoff.test.ts
// Spec sections 8.2 step 8 and 8.4, and section 13 "Invites": the handoff after setup, the invite
// email, and claiming a home.

import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sha256Hex } from "../src/bytes";
import { createInvite, giftWording, tagsOnYour } from "../src/records/invites";
import { createSession } from "../src/signin/session";
import { getTag } from "../src/tags/registry";
import { simulateTap } from "../src/tags/simulator";
import { BASE, Browser, emailsTo, signedInAs } from "./browser";
import { FURNACE_V2, addBlankTag, addPerson, addProvider, addProviderWithThing } from "./seed";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const DAY = 86_400_000;

afterEach(() => vi.restoreAllMocks());

/** A provider, one of its techs, and that tech's signed-in phone. */
async function techPhone() {
  const providerId = await addProvider("Demo Heating & Air");
  const tech = await addPerson({ id: providerId, role: "tech" });
  return { providerId, tech, browser: await signedInAs(tech.id) };
}

/** Taps a new blank tag and confirms setup through the real route. A new home unless the fields say otherwise. */
async function setUp(browser: Browser, fields: Record<string, string> = {}) {
  const uid = await addBlankTag();
  await browser.get((await simulateTap(env, BASE, uid))!);
  const photo = await browser.send("/photos", { method: "POST", body: JPEG, headers: { "content-type": "image/jpeg", origin: BASE } });
  const res = await browser.post(`/setup/${uid}`, {
    kind_id: FURNACE_V2,
    field_model: "59SC5",
    unit_photo_id: (await photo.json<{ id: string }>()).id,
    label_photo_id: "",
    place: "new",
    new_place_label: "12 Oak Street",
    ...fields,
  });
  return { uid, res, location: res.headers.get("location") ?? "", thingId: (await getTag(env.DB, uid))?.thing_id ?? null };
}

const tokenIn = (text: string) => text.match(/[0-9A-F]{64}/)![0];

const placeOf = async (thingId: string | null) =>
  (await env.DB.prepare("SELECT place_id FROM things WHERE id = ?").bind(thingId).first<{ place_id: string }>())!.place_id;

const invitesAt = async (placeId: string) =>
  (await env.DB.prepare("SELECT * FROM invites WHERE place_id = ?").bind(placeId).all<Record<string, unknown>>()).results;

const ownerOf = async (placeId: string) =>
  (await env.DB.prepare("SELECT owner_person_id, claimed_at FROM places WHERE id = ?").bind(placeId).first<{ owner_person_id: string | null; claimed_at: number | null }>())!;

/** A home with one furnace, set up by Test Heating, and a fresh invite for it. */
async function invitedHome() {
  const home = await addProviderWithThing();
  return { ...home, token: await createInvite(env.DB, home.placeId, home.techId) };
}

describe("the handoff after setup (spec section 8.2, step 8)", () => {
  it("sends a new home to its handoff page, with the code, the gift wording and Skip", async () => {
    const { browser } = await techPhone();
    const { location, thingId } = await setUp(browser);
    expect(location).toMatch(/^\/handoff\/[0-9A-F]{64}$/);

    const page = await (await browser.get(location)).text();
    expect(page).toContain("Hand it to the homeowner");
    expect(page).toContain("12 Oak Street: Furnace");
    expect(page).toContain("<svg");
    expect(page).toContain("We put a smart tag on your furnace. Tap it any time to see its history, warranty and when it");
    expect(page).toContain("Email it instead");
    expect(page).toContain(`<a class="button" href="/s/${thingId}">Skip</a>`);
    expect(page).not.toContain("Invite emailed");

    // Only a hash of the link's token is stored, and the link lasts 14 days.
    const [invite] = await invitesAt(await placeOf(thingId));
    expect(invite.token_hash).toBe(await sha256Hex(tokenIn(location)));
    expect(invite.sent_to_email).toBeNull();
    expect(Number(invite.expires_at) - Number(invite.created_at)).toBe(14 * DAY);
  });

  it("emails the invite when the tech gives the homeowner's email", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const { browser, providerId } = await techPhone();
    const { location } = await setUp(browser, { owner_email: " Pat@Example.com " });
    const token = tokenIn(location);

    const [email] = emailsTo(logSpy, "pat@example.com");
    expect(email.subject).toBe("Demo Heating & Air put a smart tag on your furnace");
    expect(email.text).toContain("We put a smart tag on your furnace.");
    expect(email.text).toContain(`${BASE}/claim/${token}`);
    expect(email.html).toContain("<strong>Demo Heating &amp; Air</strong>");
    expect(email.html).toContain(`href="${BASE}/claim/${token}"`);
    const office = await env.DB.prepare("SELECT contact_email FROM providers WHERE id = ?").bind(providerId).first<{ contact_email: string }>();
    expect(email.replyTo).toBe(office!.contact_email);

    const page = await (await browser.get(location)).text();
    expect(page).toContain("Invite emailed to pat@example.com.");
    expect(page).toContain("Email it again");
    expect(page).toContain(">Done</a>");
  });

  it("refuses a homeowner's email that is not an address, before anything is saved", async () => {
    const { browser } = await techPhone();
    const { res, uid } = await setUp(browser, { owner_email: "pat@" });
    expect(res.status).toBe(400);
    const page = await res.text();
    expect(page).toContain("email should be a full address, like name@example.com.");
    expect(page).toContain('name="owner_email" value="pat@"');
    expect((await getTag(env.DB, uid))?.status).toBe("blank");
  });

  it("goes straight to the system when the home already exists, and makes no new invite", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const { browser } = await techPhone();
    const first = await setUp(browser);
    const placeId = await placeOf(first.thingId);

    const second = await setUp(browser, { place: placeId, owner_email: "pat@example.com" });
    expect(second.location).toBe(`/s/${second.thingId}`);
    expect(await placeOf(second.thingId)).toBe(placeId);
    expect(await invitesAt(placeId)).toHaveLength(1);
    expect(emailsTo(logSpy, "pat@example.com")).toHaveLength(0);
  });

  it("shows the handoff page only to the provider that looks after the home", async () => {
    const { browser } = await techPhone();
    const { location } = await setUp(browser);
    const other = await techPhone();
    for (const visitor of [new Browser(), other.browser]) {
      const res = await visitor.get(location);
      expect(res.status).toBe(404);
      expect(await res.text()).toContain("This link does not work.");
    }
  });

  it("emails the same link from the handoff page, and says where it went", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const { browser } = await techPhone();
    const { location, thingId } = await setUp(browser);

    const bad = await browser.post(`${location}/email`, { email: "pat" });
    expect(bad.status).toBe(400);
    expect(await bad.text()).toContain("Enter a full email address, like name@example.com.");

    const sent = await browser.post(`${location}/email`, { email: "pat@example.com" });
    expect(sent.status).toBe(303);
    expect(sent.headers.get("location")).toBe(location);
    expect(emailsTo(logSpy, "pat@example.com")[0].text).toContain(`${BASE}/claim/${tokenIn(location)}`);
    const invites = await invitesAt(await placeOf(thingId));
    expect(invites).toHaveLength(1);
    expect(invites[0].sent_to_email).toBe("pat@example.com");
  });

  it("says so when the invite email cannot be sent, and still shows the code", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { browser, tech } = await techPhone();
    const { location, thingId } = await setUp(browser);

    // The demo sends real email, and here it has no key to send with.
    const demo = new Browser({ ...env, ENV: "demo", RESEND_API_KEY: undefined }, "https://localhost");
    demo.cookies.set("sid", await createSession(env.DB, tech.id));
    const res = await demo.post(`${location}/email`, { email: "pat@example.com" });
    expect(res.headers.get("location")).toBe(`${location}?unsent=1`);

    const page = await (await demo.get(`${location}?unsent=1`)).text();
    expect(page).toContain("The invite email could not be sent.");
    expect(page).toContain("<svg");
    expect((await invitesAt(await placeOf(thingId)))[0].sent_to_email).toBeNull();
  });
});

describe("inviting from a home (spec section 8.4, invite rules)", () => {
  it("lets a member of the provider that set the home up make an invite, with the logo in its email", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const home = await addProviderWithThing();
    await env.DB.prepare("UPDATE providers SET logo = 'air-concepts.png' WHERE id = ?").bind(home.providerId).run();
    const tech = await signedInAs(home.techId);

    const res = await tech.post(`/places/${home.placeId}/invite`, { email: "pat@example.com" });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toMatch(/^\/handoff\/[0-9A-F]{64}$/);
    expect(emailsTo(logSpy, "pat@example.com")[0].html).toContain(`<img src="${BASE}/brand/air-concepts.png" alt="Test Heating" height="56"/>`);

    // Without an address it only makes the code.
    const plain = await tech.post(`/places/${home.placeId}/invite`, {});
    expect(plain.headers.get("location")).toMatch(/^\/handoff\/[0-9A-F]{64}$/);
    expect(emailsTo(logSpy, "pat@example.com")).toHaveLength(1);
  });

  it("refuses anyone else, a home that has an owner, and an address that is not one", async () => {
    const home = await addProviderWithThing();
    const other = await addProviderWithThing();
    const tech = await signedInAs(home.techId);

    expect((await new Browser().post(`/places/${home.placeId}/invite`, {})).status).toBe(403);
    expect((await (await signedInAs(other.techId)).post(`/places/${home.placeId}/invite`, {})).status).toBe(403);
    expect((await tech.post("/places/no-such-home/invite", {})).status).toBe(403);
    expect((await tech.post(`/places/${home.placeId}/invite`, { email: "pat" })).status).toBe(400);
    expect(await invitesAt(home.placeId)).toHaveLength(0);

    const owner = await addPerson();
    await env.DB.prepare("UPDATE places SET owner_person_id = ? WHERE id = ?").bind(owner.id, home.placeId).run();
    const owned = await tech.post(`/places/${home.placeId}/invite`, {});
    expect(owned.status).toBe(409);
    expect(await owned.text()).toContain("This home already has an owner.");
  });
});

describe("claiming a home (spec section 8.4)", () => {
  it("shows only the kinds of system at the home and the provider's name", async () => {
    const { token } = await invitedHome();
    const res = await new Browser().get(`/claim/${token}`);
    expect(res.status).toBe(200);
    const page = await res.text();
    expect(page).toContain("Is this your home?");
    expect(page).toContain("Test Heating put a smart tag on your furnace.");
    expect(page).toContain("This is my home");
    expect(page).not.toContain("12 Oak Street");
    expect(page).not.toContain("Carrier");
    expect(page).not.toContain("SN-12345");
  });

  it("asks someone who is not signed in to sign in, and changes nothing until they press again", async () => {
    const { token, placeId } = await invitedHome();
    const res = await new Browser().post(`/claim/${token}`, {});
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(`/signin?next=%2Fclaim%2F${token}`);
    expect((await ownerOf(placeId)).owner_person_id).toBeNull();
  });

  it("makes the signed-in person the owner, marks the invite used and opens their systems", async () => {
    const { token, placeId, thingId } = await invitedHome();
    const person = await addPerson();
    const browser = await signedInAs(person.id);

    const res = await browser.post(`/claim/${token}`, {});
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/home");

    const place = await ownerOf(placeId);
    expect(place.owner_person_id).toBe(person.id);
    expect(place.claimed_at).toBeGreaterThan(0);
    expect((await invitesAt(placeId))[0]).toMatchObject({ claimed_by_person_id: person.id, claimed_at: place.claimed_at });
    expect(await (await browser.get("/home")).text()).toContain(`href="/s/${thingId}"`);
    // The owner now sees the whole record.
    expect(await (await browser.get(`/s/${thingId}`)).text()).toContain("SN-12345");
  });

  it("says a used link has already been used, and sends its owner to their systems", async () => {
    const { token, placeId } = await invitedHome();
    const owner = await addPerson();
    const ownerBrowser = await signedInAs(owner.id);
    await ownerBrowser.post(`/claim/${token}`, {});

    const stranger = await new Browser().get(`/claim/${token}`);
    expect(stranger.status).toBe(410);
    expect(await stranger.text()).toContain("This link has already been used.");

    const second = await (await signedInAs((await addPerson()).id)).post(`/claim/${token}`, {});
    expect(second.status).toBe(410);
    expect((await ownerOf(placeId)).owner_person_id).toBe(owner.id);

    expect((await ownerBrowser.get(`/claim/${token}`)).headers.get("location")).toBe("/home");
  });

  it("says an expired link has expired, and does not accept it", async () => {
    const { token, placeId } = await invitedHome();
    await env.DB.prepare("UPDATE invites SET expires_at = ? WHERE place_id = ?").bind(Date.now() - 1, placeId).run();

    const res = await new Browser().get(`/claim/${token}`);
    expect(res.status).toBe(410);
    const page = await res.text();
    expect(page).toContain("This link has expired.");
    expect(page).toContain("Ask Test Heating to send you a new one.");

    await (await signedInAs((await addPerson()).id)).post(`/claim/${token}`, {});
    expect((await ownerOf(placeId)).owner_person_id).toBeNull();
  });

  it("cancels the earlier link when a newer invite is made", async () => {
    const { token, placeId, techId } = await invitedHome();
    const newer = await createInvite(env.DB, placeId, techId);

    const old = await new Browser().get(`/claim/${token}`);
    expect(old.status).toBe(404);
    expect(await old.text()).toContain("This link does not work.");
    expect((await new Browser().get(`/claim/${newer}`)).status).toBe(200);
    expect(await invitesAt(placeId)).toHaveLength(1);
  });

  it("does not let a member of the provider that set the home up claim it", async () => {
    const { token, placeId, techId } = await invitedHome();
    const tech = await signedInAs(techId);
    expect(await (await tech.get(`/claim/${token}`)).text()).not.toContain("This is my home");

    const res = await tech.post(`/claim/${token}`, {});
    expect(res.status).toBe(403);
    expect(await res.text()).toContain("a provider cannot own a home it looks after");
    expect((await ownerOf(placeId)).owner_person_id).toBeNull();
  });

  it("treats a link that is not a token like one that does not exist", async () => {
    const res = await new Browser().get("/claim/not-a-token");
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("This link does not work.");
  });
});

describe("the gift wording (spec section 8.2, step 8)", () => {
  it("names the kind, and reads right for several systems and for the kind called Other", () => {
    expect(tagsOnYour(["Furnace"])).toBe("a smart tag on your furnace");
    expect(tagsOnYour(["Furnace", "Air conditioner"])).toBe("smart tags on your furnace and air conditioner");
    expect(tagsOnYour(["Other"])).toBe("a smart tag on your equipment");
    expect(giftWording(["Furnace"])).toBe(
      "We put a smart tag on your furnace. Tap it any time to see its history, warranty and when it's due. It's yours, free, even if you ever switch companies.",
    );
    expect(giftWording(["Furnace", "Air conditioner"])).toContain("Tap one any time");
    expect(giftWording(["Furnace", "Air conditioner"])).toContain("They're yours, free");
  });
});
```

In `test/access.test.ts`, replace:

```ts old=test/access.test.ts
import { accessFor, canSeePhoto, type Access, type ThingFacts } from "../src/access";
```

with:

```ts new=test/access.test.ts
import { accessFor, canSeePhoto, looksAfterHome, type Access, type ThingFacts } from "../src/access";
```

and replace:

```ts old=test/access.test.ts
describe("accessFor: one test per row of spec section 7", () => {
```

with:

```ts new=test/access.test.ts
describe("looksAfterHome (spec section 6, an unclaimed place)", () => {
  it("is true only for a member of the provider that created the home", () => {
    const home = { created_by_provider_id: "provider-a" };
    expect(looksAfterHome(tech, home)).toBe(true);
    expect(looksAfterHome(otherTech, home)).toBe(false);
    expect(looksAfterHome(homeowner, home)).toBe(false);
    expect(looksAfterHome(null, home)).toBe(false);
  });
});

describe("accessFor: one test per row of spec section 7", () => {
```

In `test/email.test.ts`, replace:

```ts old=test/email.test.ts
  it("reports a refusal from Resend as not sent, without logging the email itself", async () => {
```

with:

```ts new=test/email.test.ts
  it("sends the HTML version and the reply-to address when they are given", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('{"id":"abc"}', { status: 200 }));
    await sendEmail(demo, { ...email, html: "<p>Hello</p>", replyTo: "office@example.com" });
    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toMatchObject({ html: "<p>Hello</p>", reply_to: "office@example.com" });
  });

  it("reports a refusal from Resend as not sent, without logging the email itself", async () => {
```

Setup at a new home now lands on the handoff page, so tests that read the new system's id from where setup sent them read it from the tag instead. In `test/setup.test.ts`, replace:

```ts old=test/setup.test.ts
    expect(res.status).toBe(303);
    const thingId = res.headers.get("location")!.replace("/s/", "");
```

with:

```ts new=test/setup.test.ts
    expect(res.status).toBe(303);
    // A new home lands on its handoff page, so the system is found through the tag.
    expect(res.headers.get("location")).toMatch(/^\/handoff\/[0-9A-F]{64}$/);
    const thingId = (await getTag(env.DB, uid))!.thing_id!;
```

Replace:

```ts old=test/setup.test.ts
    const res = await confirm(browser, uid, { new_install: "1" });
    const thingId = res.headers.get("location")!.replace("/s/", "");
```

with:

```ts new=test/setup.test.ts
    await confirm(browser, uid, { new_install: "1" });
    const thingId = (await getTag(env.DB, uid))!.thing_id!;
```

Replace:

```ts old=test/setup.test.ts
      const res = await confirm(browser, uid, { field_filter_size: "16x25x1", ...fields });
      const row = await env.DB.prepare("SELECT details FROM things WHERE id = ?")
        .bind(res.headers.get("location")!.replace("/s/", ""))
```

with:

```ts new=test/setup.test.ts
      await confirm(browser, uid, { field_filter_size: "16x25x1", ...fields });
      const row = await env.DB.prepare("SELECT details FROM things WHERE id = ?")
        .bind((await getTag(env.DB, uid))!.thing_id)
```

Replace:

```ts old=test/setup.test.ts
    const first = await confirm(browser, uid);
    const placeId = (await env.DB.prepare("SELECT place_id FROM things WHERE id = ?")
      .bind(first.headers.get("location")!.replace("/s/", ""))
```

with:

```ts new=test/setup.test.ts
    await confirm(browser, uid);
    const placeId = (await env.DB.prepare("SELECT place_id FROM things WHERE id = ?")
      .bind((await getTag(env.DB, uid))!.thing_id)
```

Replace:

```ts old=test/setup.test.ts
    expect(second.headers.get("location")).toBe(first.headers.get("location"));
    const row = await env.DB.prepare("SELECT count(*) AS n FROM things WHERE unit_photo_id = ?").bind(unit).first<{ n: number }>();
    expect(row?.n).toBe(1);
```

with:

```ts new=test/setup.test.ts
    // The first press lands on the handoff page. The second finds the tag set up and goes to its system.
    expect(first.headers.get("location")).toMatch(/^\/handoff\//);
    expect(second.headers.get("location")).toBe(`/s/${(await getTag(env.DB, uid))!.thing_id}`);
    const row = await env.DB.prepare("SELECT count(*) AS n FROM things WHERE unit_photo_id = ?").bind(unit).first<{ n: number }>();
    expect(row?.n).toBe(1);
    expect(await count("invites")).toBe(invitesBefore + 1);
```

and replace:

```ts old=test/setup.test.ts
    const unit = await uploadPhoto(browser);
    const first = await confirm(browser, uid, { unit_photo_id: unit });
```

with:

```ts new=test/setup.test.ts
    const unit = await uploadPhoto(browser);
    const invitesBefore = await count("invites");
    const first = await confirm(browser, uid, { unit_photo_id: unit });
```

In `test/scenes.test.ts`, replace:

```ts old=test/scenes.test.ts
    const systemPage = setUp.headers.get("location")!;
    expect(systemPage).toMatch(/^\/s\/[0-9a-f-]{36}$/);
```

with:

```ts new=test/scenes.test.ts
    // A new home lands on the handoff page. Its Skip button leads to the system.
    const handoff = setUp.headers.get("location")!;
    expect(handoff).toMatch(/^\/handoff\/[0-9A-F]{64}$/);
    const systemPage = (await (await phone.get(handoff)).text()).match(/href="(\/s\/[0-9a-f-]{36})">Skip</)![1];
```

- [x] **Step 2: Run the tests to see them fail**

Run: `npx vitest run test/handoff.test.ts test/access.test.ts test/email.test.ts test/setup.test.ts test/scenes.test.ts`

Expected: `test/handoff.test.ts` fails to load, because `src/records/invites.ts` does not exist. The new access test fails with `looksAfterHome is not a function`. The new email test fails because `html` and `reply_to` are not sent. Two setup tests and the scene test fail because setup still lands on the system page.

- [x] **Step 3: Add the rule for who looks after an unclaimed home**

Add to the end of `src/access.ts`:

```ts old=src/access.ts
        (photo.access.view === "provider" && photo.access.providerId === photo.logProviderId)
      );
  }
}
```

```ts new=src/access.ts
        (photo.access.view === "provider" && photo.access.providerId === photo.logProviderId)
      );
  }
}

/**
 * A home is looked after by the provider that created it (spec section 6). Its members may invite
 * the homeowner. They may not claim the home themselves.
 */
export function looksAfterHome(viewer: Viewer, home: { created_by_provider_id: string }): boolean {
  return !!viewer?.providerId && viewer.providerId === home.created_by_provider_id;
}
```

- [x] **Step 4: Let an email carry an HTML version and a reply-to address**

In `src/email.ts`, replace:

```ts old=src/email.ts
export type Email = { to: string; subject: string; text: string };
```

with:

```ts new=src/email.ts
export type Email = {
  to: string;
  subject: string;
  text: string;
  /** An HTML version, for an email that shows a provider's logo. The text is always sent as well. */
  html?: string;
  /** Where a reply goes. Without it a reply goes to the sending address, which nobody reads. */
  replyTo?: string;
};
```

and replace:

```ts old=src/email.ts
      body: JSON.stringify({ from: env.EMAIL_FROM, to: email.to, subject: email.subject, text: email.text }),
```

with:

```ts new=src/email.ts
      // A part that was not given is left out of the request.
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: email.to,
        subject: email.subject,
        text: email.text,
        html: email.html,
        reply_to: email.replyTo,
      }),
```

- [x] **Step 5: Add a shared page for something that cannot go ahead**

Add to the end of `src/pages/layout.tsx`:

```tsx old=src/pages/layout.tsx
    <main>${props.children}</main>
  </body>
</html>`;
}
```

```tsx new=src/pages/layout.tsx
    <main>${props.children}</main>
  </body>
</html>`;
}

/** A short page for a link or an action that cannot go ahead, with a way on. */
export function Stopped(props: { title: string; children?: Child }) {
  return (
    <Layout title={props.title}>
      <h1>{props.title}</h1>
      {props.children}
      <p>
        <a href="/">Go to the home page</a>
      </p>
    </Layout>
  );
}
```

- [x] **Step 6: Add invites**

```ts file=src/records/invites.ts
// Invites (spec section 8.4): one-time links a homeowner uses to claim a home. A link holds a
// random 32-byte token, and only the token's hash is stored.

import { randomToken, sha256Hex } from "../bytes";

const DAY = 86_400_000;
export const INVITE_DAYS = 14;

/** An invite with what its pages need to know about the home and the provider that looks after it. */
export type Invite = {
  token_hash: string;
  place_id: string;
  sent_to_email: string | null;
  expires_at: number;
  claimed_by_person_id: string | null;
  place_label: string | null;
  owner_person_id: string | null;
  created_by_provider_id: string;
  provider_name: string;
  provider_logo: string | null;
  provider_email: string;
  /** The kinds of system at the home, oldest first, such as ["Furnace", "Air conditioner"]. */
  kinds: string[];
  /** The newest system at the home, where the handoff page leads on to. */
  newest_thing_id: string | null;
};

/** Makes a new invite for a home and cancels any earlier unused one. Returns the token for its link. */
export async function createInvite(db: D1Database, placeId: string, personId: string): Promise<string> {
  const token = randomToken();
  const now = Date.now();
  await db.batch([
    db.prepare("DELETE FROM invites WHERE place_id = ? AND claimed_at IS NULL").bind(placeId),
    db
      .prepare("INSERT INTO invites (token_hash, place_id, created_by_person_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?)")
      .bind(await sha256Hex(token), placeId, personId, now, now + INVITE_DAYS * DAY),
  ]);
  return token;
}

/** The invite this link's token belongs to, or null. A cancelled invite is gone, so it reads as null too. */
export async function findInvite(db: D1Database, token: string): Promise<Invite | null> {
  if (!/^[0-9A-F]{64}$/.test(token)) return null;
  const row = await db
    .prepare(
      `SELECT i.token_hash, i.place_id, i.sent_to_email, i.expires_at, i.claimed_by_person_id,
         pl.label AS place_label, pl.owner_person_id, pl.created_by_provider_id,
         pr.name AS provider_name, pr.logo AS provider_logo, pr.contact_email AS provider_email,
         (SELECT json_group_array(name) FROM
           (SELECT k.name FROM things t JOIN kinds k ON k.id = t.kind_id WHERE t.place_id = pl.id ORDER BY t.created_at, t.rowid)) AS kinds,
         (SELECT id FROM things WHERE place_id = pl.id ORDER BY created_at DESC, rowid DESC LIMIT 1) AS newest_thing_id
       FROM invites i
       JOIN places pl ON pl.id = i.place_id
       JOIN providers pr ON pr.id = pl.created_by_provider_id
       WHERE i.token_hash = ?`,
    )
    .bind(await sha256Hex(token))
    .first<Omit<Invite, "kinds"> & { kinds: string }>();
  return row ? { ...row, kinds: JSON.parse(row.kinds) } : null;
}

/** Why an invite can no longer be used, or null when it can. */
export function inviteProblem(invite: Invite): "used" | "expired" | null {
  if (invite.claimed_by_person_id !== null || invite.owner_person_id !== null) return "used";
  return invite.expires_at <= Date.now() ? "expired" : null;
}

/**
 * Makes this person the owner of the invite's home (spec section 8.4, step 3). Both changes happen
 * together, and only for an unused, unexpired invite to a home nobody owns, so two people pressing
 * at once cannot both succeed. True when this person is now the owner.
 */
export async function claimInvite(db: D1Database, invite: Invite, personId: string): Promise<boolean> {
  const now = Date.now();
  const [claimed] = await db.batch([
    db
      .prepare(
        `UPDATE invites SET claimed_by_person_id = ?1, claimed_at = ?2
         WHERE token_hash = ?3 AND claimed_at IS NULL AND expires_at > ?2
           AND (SELECT owner_person_id FROM places WHERE id = invites.place_id) IS NULL`,
      )
      .bind(personId, now, invite.token_hash),
    db
      .prepare(
        `UPDATE places SET owner_person_id = ?1, claimed_at = ?2
         WHERE id = ?3 AND owner_person_id IS NULL
           AND EXISTS (SELECT 1 FROM invites WHERE token_hash = ?4 AND claimed_by_person_id = ?1 AND claimed_at = ?2)`,
      )
      .bind(personId, now, invite.place_id, invite.token_hash),
  ]);
  return claimed.meta.changes === 1;
}

/** Records where an invite was emailed, for the handoff page. */
export async function markInviteSent(db: D1Database, tokenHash: string, email: string): Promise<void> {
  await db.prepare("UPDATE invites SET sent_to_email = ? WHERE token_hash = ?").bind(email, tokenHash).run();
}

/** "a smart tag on your furnace", or "smart tags on your furnace and air conditioner". */
export function tagsOnYour(kinds: string[]): string {
  // "Other" is a kind's name, not a word anyone uses for their equipment.
  const names = [...new Set(kinds.map((kind) => (kind === "Other" ? "equipment" : kind.toLowerCase())))];
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? "equipment");
  return kinds.length > 1 ? `smart tags on your ${list}` : `a smart tag on your ${list}`;
}

/** The gift wording on the handoff page and in the invite email (spec section 8.2, step 8). */
export function giftWording(kinds: string[]): string {
  const one = kinds.length <= 1;
  return `We put ${tagsOnYour(kinds)}. Tap ${one ? "it" : "one"} any time to see its history, warranty and when it's due. ${one ? "It's" : "They're"} yours, free, even if you ever switch companies.`;
}
```

- [x] **Step 7: Add the handoff page, the invite email and the claim page**

```tsx file=src/records/handoff.tsx
// Handing a home to its owner (spec sections 8.2 step 8 and 8.4): the handoff page a tech shows
// after setup, the invite email, and the page where the homeowner claims the home.

import { Hono } from "hono";
import type { Context } from "hono";
import { raw } from "hono/html";
import { renderSVG } from "uqr";
import { looksAfterHome } from "../access";
import { sendEmail } from "../email";
import type { AppEnv } from "../env";
import { ProviderHeader, logoPath } from "../pages/brand";
import { APP_NAME, Layout, Stopped } from "../pages/layout";
import { normalizeEmail } from "../signin/codes";
import { signInLink } from "../signin/routes";
import { signedIn, type SignedIn } from "../signin/session";
import {
  INVITE_DAYS,
  claimInvite,
  createInvite,
  findInvite,
  giftWording,
  inviteProblem,
  markInviteSent,
  tagsOnYour,
  type Invite,
} from "./invites";

export const handoffRoutes = new Hono<AppEnv>();

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const origin = (c: Context<AppEnv>) => new URL(c.req.url).origin;

/** Emails an invite's link to the homeowner. True when the email was handed over for delivery. */
async function emailInvite(c: Context<AppEnv>, invite: Invite, token: string, to: string): Promise<boolean> {
  const link = `${origin(c)}/claim/${token}`;
  const gift = giftWording(invite.kinds);
  const logo = logoPath(invite.provider_logo);
  const note = `This link works once, for ${INVITE_DAYS} days. If you were not expecting it, you can ignore this email.`;
  const html = await (
    <div style="font: 16px/1.5 system-ui, sans-serif; max-width: 32rem">
      <p>{logo ? <img src={origin(c) + logo} alt={invite.provider_name} height="56" /> : <strong>{invite.provider_name}</strong>}</p>
      <p>{gift}</p>
      <p>
        <a href={link}>See your home's systems</a>
      </p>
      <p>{note}</p>
      <p style="font-size: 13px">Maintained with {APP_NAME}</p>
    </div>
  );
  const sent = await sendEmail(c.env, {
    to,
    subject: `${invite.provider_name} put ${tagsOnYour(invite.kinds)}`,
    text: `${gift}\n\nSee your home's systems:\n${link}\n\n${note}\n\n${invite.provider_name}, maintained with ${APP_NAME}`,
    html: html.toString(),
    replyTo: invite.provider_email,
  });
  if (sent) await markInviteSent(c.env.DB, invite.token_hash, to);
  return sent;
}

/**
 * Makes a new invite for a home, emails it when an address is given, and returns the address of
 * its handoff page. Setup and the invite action both start a handoff this way.
 */
export async function startHandoff(c: Context<AppEnv>, placeId: string, personId: string, email: string | null): Promise<string> {
  const token = await createInvite(c.env.DB, placeId, personId);
  if (!email) return `/handoff/${token}`;
  const invite = await findInvite(c.env.DB, token);
  return invite && (await emailInvite(c, invite, token, email)) ? `/handoff/${token}` : `/handoff/${token}?unsent=1`;
}

/** A link that does not exist, and a page someone may not see, look the same. */
function noSuchLink(c: Context<AppEnv>) {
  return c.html(
    <Stopped title="This link does not work.">
      <p>Ask your service provider to send you a new one.</p>
    </Stopped>,
    404,
  );
}

function HandoffPage(props: { invite: Invite; token: string; origin: string; unsent?: boolean; error?: string; typed?: string }) {
  const { invite, token } = props;
  const claimed = inviteProblem(invite) === "used";
  return (
    <Layout title="Hand it to the homeowner">
      <h1>Hand it to the homeowner</h1>
      <p>
        {invite.place_label || "This home"}: {invite.kinds.join(", ")}
      </p>
      {claimed ? (
        <p class="ok">The homeowner has claimed this home. There is nothing more to do.</p>
      ) : (
        <>
          {invite.sent_to_email ? <p class="ok">Invite emailed to {invite.sent_to_email}.</p> : null}
          {props.unsent ? <p class="warn">The invite email could not be sent. Check the address and send it again, or show the code below.</p> : null}
          {props.error ? <p class="warn">{props.error}</p> : null}
          <p>Ask the homeowner to scan this code with their phone camera.</p>
          <div class="qr">{raw(renderSVG(`${props.origin}/claim/${token}`, { ecc: "M", border: 2 }))}</div>
          <p>{giftWording(invite.kinds)}</p>
          <form method="post" action={`/handoff/${token}/email`}>
            <label>
              Homeowner's email
              <input type="email" name="email" value={props.typed ?? ""} maxlength={254} autocomplete="off" required />
            </label>
            <button type="submit">{invite.sent_to_email ? "Email it again" : "Email it instead"}</button>
          </form>
        </>
      )}
      <p>
        <a class="button" href={invite.newest_thing_id ? `/s/${invite.newest_thing_id}` : "/"}>
          {claimed || invite.sent_to_email ? "Done" : "Skip"}
        </a>
      </p>
    </Layout>
  );
}

/** The invite behind a handoff address, for a member of the provider that looks after the home. Otherwise null. */
async function loadHandoff(c: Context<AppEnv>): Promise<{ invite: Invite; token: string } | null> {
  const token = c.req.param("token")!;
  const invite = await findInvite(c.env.DB, token);
  // ponytail: an expired invite's handoff page reads as a dead link. A new invite replaces it.
  if (!invite || !looksAfterHome(await signedIn(c), invite) || inviteProblem(invite) === "expired") return null;
  return { invite, token };
}

handoffRoutes.get("/handoff/:token", async (c) => {
  const loaded = await loadHandoff(c);
  if (!loaded) return noSuchLink(c);
  return c.html(<HandoffPage invite={loaded.invite} token={loaded.token} origin={origin(c)} unsent={c.req.query("unsent") === "1"} />);
});

handoffRoutes.post("/handoff/:token/email", async (c) => {
  const loaded = await loadHandoff(c);
  if (!loaded || inviteProblem(loaded.invite)) return noSuchLink(c);
  const { invite, token } = loaded;

  const typed = text((await c.req.parseBody()).email);
  const email = normalizeEmail(typed);
  if (!email) {
    return c.html(
      <HandoffPage invite={invite} token={token} origin={origin(c)} typed={typed} error="Enter a full email address, like name@example.com." />,
      400,
    );
  }
  // ponytail: no cap on invite emails. Only a provider's own members reach this. Add a cap per
  // home when providers can sign themselves up.
  const sent = await emailInvite(c, invite, token, email);
  return c.redirect(sent ? `/handoff/${token}` : `/handoff/${token}?unsent=1`, 303);
});

// Spec section 9: a member of the provider that created a home makes an invite for it, as a code
// to scan, and by email when an address is given. The office page's invite button posts here.
handoffRoutes.post("/places/:id/invite", async (c) => {
  const me = await signedIn(c);
  const place = await c.env.DB.prepare("SELECT id, owner_person_id, created_by_provider_id FROM places WHERE id = ?")
    .bind(c.req.param("id"))
    .first<{ id: string; owner_person_id: string | null; created_by_provider_id: string }>();
  if (!me || !place || !looksAfterHome(me, place)) {
    return c.html(
      <Stopped title="You cannot invite anyone to this home.">
        <p>Only the provider that set it up can.</p>
      </Stopped>,
      403,
    );
  }
  if (place.owner_person_id) {
    return c.html(
      <Stopped title="This home already has an owner.">
        <p>Its owner can already see it, so no invite is needed.</p>
      </Stopped>,
      409,
    );
  }
  const typed = text((await c.req.parseBody()).email);
  const email = typed ? normalizeEmail(typed) : null;
  if (typed && !email) {
    return c.html(
      <Stopped title="That email address is not complete.">
        <p>Go back and enter a full address, like name@example.com.</p>
      </Stopped>,
      400,
    );
  }
  return c.redirect(await startHandoff(c, place.id, me.personId, email), 303);
});

function ClaimPage(props: { invite: Invite; token: string; me: SignedIn | null }) {
  const { invite, me } = props;
  const here = `/claim/${props.token}`;
  return (
    <Layout title="Is this your home?">
      <ProviderHeader name={invite.provider_name} logo={invite.provider_logo} />
      <h1>Is this your home?</h1>
      <p>
        {invite.provider_name} put {tagsOnYour(invite.kinds)}.
      </p>
      {looksAfterHome(me, invite) ? (
        <p class="warn">
          You are signed in as a member of {invite.provider_name}, and a provider cannot own a home it looks after. Sign out, then open this
          link again as the homeowner.
        </p>
      ) : (
        <form method="post" action={here}>
          <button type="submit">This is my home</button>
        </form>
      )}
      {me ? (
        <p class="hint">
          Signed in as {me.email}. <a href={signInLink(here)}>Sign out</a>
        </p>
      ) : (
        <p class="hint">Next, you sign in with a code we email you.</p>
      )}
      <p class="hint">Maintained with {APP_NAME}</p>
    </Layout>
  );
}

/** The page for a claim link that cannot be used. The invite's owner is sent to their systems instead. */
function cannotUse(c: Context<AppEnv>, invite: Invite | null, me: SignedIn | null) {
  if (!invite) return noSuchLink(c);
  if (inviteProblem(invite) === "expired") {
    return c.html(
      <Stopped title="This link has expired.">
        <p>Ask {invite.provider_name} to send you a new one.</p>
      </Stopped>,
      410,
    );
  }
  if (me && invite.claimed_by_person_id === me.personId) return c.redirect("/home", 302);
  return c.html(
    <Stopped title="This link has already been used.">
      <p>If this is your home, sign in with the email address you used before.</p>
      {me ? null : (
        <p>
          <a class="button" href={signInLink("/home")}>
            Sign in
          </a>
        </p>
      )}
    </Stopped>,
    410,
  );
}

handoffRoutes.get("/claim/:token", async (c) => {
  const token = c.req.param("token");
  const me = await signedIn(c);
  const invite = await findInvite(c.env.DB, token);
  if (!invite || inviteProblem(invite)) return cannotUse(c, invite, me);
  return c.html(<ClaimPage invite={invite} token={token} me={me} />);
});

// Opening the link changes nothing, because email scanners open links on their own. Only this
// press, by a signed-in person, claims the home.
handoffRoutes.post("/claim/:token", async (c) => {
  const token = c.req.param("token");
  const me = await signedIn(c);
  const invite = await findInvite(c.env.DB, token);
  if (!invite || inviteProblem(invite)) return cannotUse(c, invite, me);
  // Sign-in comes back to the claim page, where the button is pressed once more.
  if (!me) return c.redirect(signInLink(`/claim/${token}`), 303);
  if (looksAfterHome(me, invite)) return c.html(<ClaimPage invite={invite} token={token} me={me} />, 403);
  if (await claimInvite(c.env.DB, invite, me.personId)) return c.redirect("/home", 303);
  // Someone else claimed it in the same moment.
  return cannotUse(c, await findInvite(c.env.DB, token), me);
});
```

In `src/index.tsx`, replace:

```tsx old=src/index.tsx
import { homeRoutes } from "./records/home";
```

with:

```tsx new=src/index.tsx
import { handoffRoutes } from "./records/handoff";
import { homeRoutes } from "./records/home";
```

and replace:

```tsx old=src/index.tsx
app.route("/", homeRoutes);
```

with:

```tsx new=src/index.tsx
app.route("/", homeRoutes);
app.route("/", handoffRoutes);
```

- [x] **Step 8: Add the homeowner's email to setup, and send a new home to its handoff**

In `src/records/setup.tsx`, replace:

```tsx old=src/records/setup.tsx
import { PhotoInput } from "../pages/photo-input";
import { signInLink } from "../signin/routes";
```

with:

```tsx new=src/records/setup.tsx
import { PhotoInput } from "../pages/photo-input";
import { normalizeEmail } from "../signin/codes";
import { signInLink } from "../signin/routes";
```

Replace:

```tsx old=src/records/setup.tsx
import { notActive } from "../tags/routes";
import { isOwnUnusedPhoto } from "./photos";
```

with:

```tsx new=src/records/setup.tsx
import { notActive } from "../tags/routes";
import { startHandoff } from "./handoff";
import { isOwnUnusedPhoto } from "./photos";
```

Replace:

```tsx old=src/records/setup.tsx
  new_place_label: string;
  new_install: boolean;
};
```

with:

```tsx new=src/records/setup.tsx
  new_place_label: string;
  /** For a new home: where the homeowner's invite is emailed. Empty when the tech left it out. */
  owner_email: string;
  new_install: boolean;
};
```

Replace:

```tsx old=src/records/setup.tsx
            <input name="new_place_label" value={values.new_place_label} maxlength={MAX_TEXT} />
          </label>
```

with:

```tsx new=src/records/setup.tsx
            <input name="new_place_label" value={values.new_place_label} maxlength={MAX_TEXT} />
          </label>
          <label>
            Homeowner's email for a new home, to send their invite (optional)
            <input type="email" name="owner_email" value={values.owner_email} maxlength={254} autocomplete="off" />
          </label>
```

Replace:

```tsx old=src/records/setup.tsx
    new_place_label: text("new_place_label"),
    new_install: text("new_install") === "1",
```

with:

```tsx new=src/records/setup.tsx
    new_place_label: text("new_place_label"),
    owner_email: text("owner_email"),
    new_install: text("new_install") === "1",
```

Replace:

```tsx old=src/records/setup.tsx
  if (values.place !== "new") {
    const place = await db
```

with:

```tsx new=src/records/setup.tsx
  if (values.place === "new" && values.owner_email && !normalizeEmail(values.owner_email)) {
    return { message: "The homeowner's email should be a full address, like name@example.com." };
  }
  if (values.place !== "new") {
    const place = await db
```

Replace:

```tsx old=src/records/setup.tsx
    new_place_label: "",
    new_install: false,
  };
```

with:

```tsx new=src/records/setup.tsx
    new_place_label: "",
    owner_email: "",
    new_install: false,
  };
```

Replace:

```tsx old=src/records/setup.tsx
  if (thingId) return c.redirect(`/s/${thingId}`, 303);
```

with:

```tsx new=src/records/setup.tsx
  if (thingId) {
    // A system added to a home that already exists goes straight to its page. A new invite would
    // cancel the one the homeowner may already hold.
    if (values.place !== "new") return c.redirect(`/s/${thingId}`, 303);
    // A new home gets its handoff: a one-time code for the homeowner, emailed too when the tech
    // gave an address. A second press of Confirm skips this and lands on the system page.
    const home = await c.env.DB.prepare("SELECT place_id FROM things WHERE id = ?").bind(thingId).first<{ place_id: string }>();
    return c.redirect(await startHandoff(c, home!.place_id, me.personId, normalizeEmail(values.owner_email)), 303);
  }
```

- [x] **Step 9: Run everything**

Run: `npm test && npm run typecheck`

Expected: 26 test files and 288 tests passed, and the type check prints no errors.

- [x] **Step 10: Commit**

```bash
git add src/access.ts src/email.ts src/pages/layout.tsx src/records/invites.ts src/records/handoff.tsx src/records/setup.tsx src/index.tsx test/browser.ts test/handoff.test.ts test/access.test.ts test/email.test.ts test/setup.test.ts test/scenes.test.ts
git commit -m "Add the invite, the handoff page after setup, and claiming a home"
```

---

### Task 5: Request service

**Changed during execution (2026-12-04).** The task review found two faults in the code below, and both were fixed in a follow-up commit. First, the "already sent" check looked for the request's number only on this system, while the entry's number must be unique across all entries, so a reused number could send an email that was never recorded and did not count toward the limit. The check now looks across all entries and refuses a number that belongs to anything else. Second, two presses in the same instant could tell the owner the request failed when it had been sent, because Resend answers the second press with "try again later" while the first is still being sent. `sendEmail` now waits and asks again, up to three times, and then reports the first press's result. The code blocks below show the code as first written.

The owner presses "Request service" on a system, adds an optional message and phone number, and the provider that holds the system's service button gets an email it can reply to (Stage 0 spec section 8.5). The request joins the system's history.

**Files:**
- Create: `src/records/request.tsx`, `test/request.test.ts`
- Modify: `src/email.ts`, `src/records/things.ts`, `src/records/system.tsx`, `src/records/home.tsx`, `src/index.tsx`, `test/email.test.ts`

**Interfaces:**
- Consumes: `Stopped` from `src/pages/layout.tsx` and `emailsTo` from `test/browser.ts` (Task 4), `CallButton` and `ProviderHeader` (Task 2), `SELECT_THINGS` (Task 3).
- Produces:
  - `Email` gains optional `idempotencyKey`. Resend sends an email with the same key and the same contents only once in 24 hours.
  - `ThingRecord` gains `service_provider_email: string | null` and `last_request_at: number | null`.
  - `RequestCard = { message, name, email, phone, to_provider_id, to_provider_name }`, all strings, in `src/records/things.ts`. A log entry's `card` may hold these.
  - `logsFor` also gives a provider the service requests sent to it.
  - `RequestSent(props: { thing: ThingRecord; timeZone: string })`, exported from `src/records/system.tsx`.
  - `requestRoutes` with `GET /s/:thingId/request` and `POST /s/:thingId/request`.

- [x] **Step 1: Write the failing tests**

```ts file=test/request.test.ts
// Spec section 8.5, and section 13 "Service request email": the owner asks the provider for service.

import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { formatDate, formatMonth } from "../src/pages/format";
import { addMonths } from "../src/records/due";
import { createSession } from "../src/signin/session";
import { BASE, Browser, emailsTo, signedInAs } from "./browser";
import { FURNACE_V2, addPerson, addProvider, addThing } from "./seed";

const DAY = 86_400_000;

afterEach(() => vi.restoreAllMocks());

/** Pat Lee's furnace, made in 2019, looked after by Test Heating, with one visit 40 days ago. */
async function ownedFurnace() {
  const providerId = await addProvider();
  await env.DB.prepare("UPDATE providers SET phone = '(714) 555-0100' WHERE id = ?").bind(providerId).run();
  const office = (await env.DB.prepare("SELECT contact_email FROM providers WHERE id = ?").bind(providerId).first<{ contact_email: string }>())!.contact_email;
  const tech = await addPerson({ id: providerId, role: "tech" });
  const owner = await addPerson(undefined, "Pat Lee");
  const thing = await addThing({ providerId, techId: tech.id, ownerId: owner.id, kindId: FURNACE_V2, createdAt: Date.now() - 400 * DAY });
  const visitedAt = Date.now() - 40 * DAY;
  await env.DB.prepare(
    `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, verified_on_site, created_at)
     VALUES (?, ?, 'visit', ?, ?, '{"summary":"Annual service. Replaced the filter."}', 1, ?)`,
  )
    .bind(crypto.randomUUID(), thing.thingId, tech.id, providerId, visitedAt)
    .run();
  return { providerId, office, techId: tech.id, owner, visitedAt, browser: await signedInAs(owner.id), ...thing };
}

const requests = async (thingId: string) =>
  (await env.DB.prepare("SELECT * FROM logs WHERE thing_id = ? AND type = 'service_request' ORDER BY rowid").bind(thingId).all<Record<string, unknown>>())
    .results;

/** Opens the form and returns the fields to send it with. */
async function form(browser: Browser, thingId: string, fields: Record<string, string> = {}): Promise<Record<string, string>> {
  const page = await (await browser.get(`/s/${thingId}/request`)).text();
  return { request_id: page.match(/name="request_id" value="([^"]+)"/)![1], message: "", phone: "", ...fields };
}

describe("the Request service button (spec sections 8.4 and 8.5)", () => {
  it("is offered to the owner, on the system page and on their card, and to nobody else", async () => {
    const home = await ownedFurnace();
    const link = `href="/s/${home.thingId}/request"`;
    expect(await (await home.browser.get(`/s/${home.thingId}`)).text()).toContain(link);
    expect(await (await home.browser.get("/home")).text()).toContain(link);
    expect(await (await (await signedInAs(home.techId)).get(`/s/${home.thingId}`)).text()).not.toContain(link);
    expect(await (await new Browser().get(`/s/${home.thingId}`)).text()).not.toContain(link);
  });
});

describe("the request form", () => {
  it("shows the owner the form and says what is shared", async () => {
    const home = await ownedFurnace();
    const res = await home.browser.get(`/s/${home.thingId}/request`);
    expect(res.status).toBe(200);
    const page = await res.text();
    expect(page).toContain("<h1>Request service</h1>");
    expect(page).toContain("Furnace, 12 Oak Street");
    expect(page).toContain(`Test Heating gets your name (Pat Lee), your email address (${home.owner.email}) and this system`);
    expect(page).toContain("Send request");
  });

  it("sends someone not signed in to sign in, and refuses anyone who is not the owner", async () => {
    const home = await ownedFurnace();
    const anonymous = await new Browser().get(`/s/${home.thingId}/request`);
    expect(anonymous.status).toBe(302);
    expect(anonymous.headers.get("location")).toBe(`/signin?next=%2Fs%2F${home.thingId}%2Frequest`);

    const tech = await signedInAs(home.techId);
    const page = await tech.get(`/s/${home.thingId}/request`);
    expect(page.status).toBe(403);
    expect(await page.text()).toContain("You cannot request service here.");
    const sent = await tech.post(`/s/${home.thingId}/request`, { request_id: crypto.randomUUID(), message: "Hello", phone: "" });
    expect(sent.status).toBe(403);
    expect(await requests(home.thingId)).toHaveLength(0);

    expect((await home.browser.get("/s/no-such-system/request")).status).toBe(404);
  });
});

describe("sending a request (spec section 8.5)", () => {
  it("emails the provider what it needs, with the owner as the reply-to address, and records the request", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const home = await ownedFurnace();
    const fields = await form(home.browser, home.thingId, { message: "No heat since this morning.", phone: "714 555 0199" });
    const res = await home.browser.post(`/s/${home.thingId}/request`, fields);
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(`/s/${home.thingId}`);

    const [email] = emailsTo(logSpy, home.office);
    expect(email.subject).toBe("Service request: Furnace, 12 Oak Street");
    expect(email.replyTo).toBe(home.owner.email);
    expect(email.html).toBeUndefined();
    const age = new Date().getUTCFullYear() - 2019;
    for (const line of [
      "Pat Lee asked for service on this system.",
      "Message: No heat since this morning.",
      `Email: ${home.owner.email}`,
      "Phone: 714 555 0199",
      "System: Furnace",
      "Model: 59SC5",
      "Serial number: SN-12345",
      `Year made: 2019 (about ${age} years old)`,
      "Home: 12 Oak Street",
      `Last visit: ${formatDate(home.visitedAt, "UTC", false)}. Annual service. Replaced the filter.`,
      `Next tune-up due: ${formatMonth(addMonths(home.visitedAt, 12), "UTC")}`,
      `${BASE}/s/${home.thingId}`,
    ]) {
      expect(email.text).toContain(line);
    }

    const [log] = await requests(home.thingId);
    expect(log).toMatchObject({ id: fields.request_id, author_person_id: home.owner.id, author_provider_id: null, verified_on_site: 0 });
    expect(JSON.parse(log.card as string)).toEqual({
      message: "No heat since this morning.",
      name: "Pat Lee",
      email: home.owner.email,
      phone: "714 555 0199",
      to_provider_id: home.providerId,
      to_provider_name: "Test Heating",
    });

    // The owner sees that it went, on the system page and on their card.
    const sentLine = `Service request sent to Test Heating on ${formatDate(Date.now(), "UTC", false)}.`;
    const page = await (await home.browser.get(`/s/${home.thingId}`)).text();
    expect(page).toContain(sentLine);
    expect(page).toContain("Service request</strong>");
    expect(page).toContain("No heat since this morning.");
    expect(await (await home.browser.get("/home")).text()).toContain(sentLine);
  });

  it("shows a request to the provider it went to, with the contact details shared, and to no other provider", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const home = await ownedFurnace();
    await home.browser.post(`/s/${home.thingId}/request`, await form(home.browser, home.thingId, { message: "No heat since this morning." }));
    // A request that went to some other provider, as the next spec will allow.
    await env.DB.prepare(
      `INSERT INTO logs (id, thing_id, type, author_person_id, card, verified_on_site, created_at)
       VALUES (?, ?, 'service_request', ?, '{"message":"For someone else.","to_provider_id":"another-provider"}', 0, ?)`,
    )
      .bind(crypto.randomUUID(), home.thingId, home.owner.id, Date.now())
      .run();

    const page = await (await (await signedInAs(home.techId)).get(`/s/${home.thingId}`)).text();
    expect(page).toContain("Service request</strong>");
    expect(page).toContain("No heat since this morning.");
    expect(page).toContain(`From Pat Lee, ${home.owner.email}`);
    expect(page).not.toContain("For someone else.");
  });

  it("records one request and sends one email when Send is pressed twice", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const home = await ownedFurnace();
    const fields = await form(home.browser, home.thingId, { message: "Pressed twice." });
    await home.browser.post(`/s/${home.thingId}/request`, fields);
    const second = await home.browser.post(`/s/${home.thingId}/request`, fields);
    expect(second.status).toBe(303);
    expect(await requests(home.thingId)).toHaveLength(1);
    expect(emailsTo(logSpy, home.office)).toHaveLength(1);
  });

  it("accepts at most 3 requests for a system in a day (spec section 11)", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const home = await ownedFurnace();
    for (let i = 0; i < 3; i++) {
      expect((await home.browser.post(`/s/${home.thingId}/request`, await form(home.browser, home.thingId))).status).toBe(303);
    }
    const fourth = await home.browser.post(`/s/${home.thingId}/request`, await form(home.browser, home.thingId));
    expect(fourth.status).toBe(429);
    const page = await fourth.text();
    expect(page).toContain("This system has had 3 requests in the last day.");
    expect(page).toContain('href="tel:7145550100"');
    expect(await requests(home.thingId)).toHaveLength(3);
    expect(emailsTo(logSpy, home.office)).toHaveLength(3);
  });

  it("records nothing when the email cannot be sent, says so, and keeps what was typed", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const home = await ownedFurnace();
    // The demo sends real email, and here it has no key to send with.
    const demo = new Browser({ ...env, ENV: "demo", RESEND_API_KEY: undefined }, "https://localhost");
    demo.cookies.set("sid", await createSession(env.DB, home.owner.id));
    const fields = await form(demo, home.thingId, { message: "Still no heat." });

    const res = await demo.post(`/s/${home.thingId}/request`, fields);
    expect(res.status).toBe(502);
    const page = await res.text();
    expect(page).toContain("The request could not be sent.");
    expect(page).toContain("Still no heat.");
    // The next try is a new request, so the email service does not mistake it for a repeat.
    expect(page.match(/name="request_id" value="([^"]+)"/)![1]).not.toBe(fields.request_id);
    expect(await requests(home.thingId)).toHaveLength(0);
  });

  it("refuses a message that is too long, a phone number that is not one, and a form without its id", async () => {
    const home = await ownedFurnace();
    const send = async (fields: Record<string, string>) =>
      home.browser.post(`/s/${home.thingId}/request`, { ...(await form(home.browser, home.thingId)), ...fields });

    const long = await send({ message: "x".repeat(1001) });
    expect(long.status).toBe(400);
    expect(await long.text()).toContain("The message can be up to 1,000 letters.");
    const phone = await send({ phone: "call me" });
    expect(phone.status).toBe(400);
    expect(await phone.text()).toContain("The phone number should be digits");
    expect((await send({ request_id: "not-an-id" })).status).toBe(400);
    expect(await requests(home.thingId)).toHaveLength(0);
  });
});
```

In `test/email.test.ts`, replace:

```ts old=test/email.test.ts
  it("reports a refusal from Resend as not sent, without logging the email itself", async () => {
```

with:

```ts new=test/email.test.ts
  it("passes on a key that stops a repeat from being sent twice, and keeps the subject on one line", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('{"id":"abc"}', { status: 200 }));
    await sendEmail(demo, { ...email, subject: "Service request: Furnace,\r\n12 Oak Street", idempotencyKey: "request-1" });
    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)["Idempotency-Key"]).toBe("request-1");
    expect(JSON.parse(init.body as string).subject).toBe("Service request: Furnace, 12 Oak Street");
  });

  it("reports a refusal from Resend as not sent, without logging the email itself", async () => {
```

- [x] **Step 2: Run the tests to see them fail**

Run: `npx vitest run test/request.test.ts test/email.test.ts`

Expected: every test in `test/request.test.ts` fails, most because `/s/.../request` answers 404, and the new email test fails because no `Idempotency-Key` header is sent.

- [x] **Step 3: Let an email carry a key against repeats**

In `src/email.ts`, replace:

```ts old=src/email.ts
  replyTo?: string;
};
```

with:

```ts new=src/email.ts
  replyTo?: string;
  /** Resend sends an email with the same key and the same contents only once in 24 hours. */
  idempotencyKey?: string;
};
```

Replace:

```ts old=src/email.ts
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
```

with:

```ts new=src/email.ts
      headers: {
        authorization: `Bearer ${env.RESEND_API_KEY}`,
        "content-type": "application/json",
        ...(email.idempotencyKey ? { "Idempotency-Key": email.idempotencyKey } : {}),
      },
```

and replace:

```ts old=src/email.ts
        subject: email.subject,
```

with:

```ts new=src/email.ts
        // A subject can hold words a person typed, such as a home's name. It stays on one line.
        subject: email.subject.replace(/[\r\n]+/g, " "),
```

- [x] **Step 4: Carry what a request needs on a system, and show a provider the requests sent to it**

In `src/records/things.ts`, replace:

```ts old=src/records/things.ts
  service_provider_logo: string | null;
  tag_uid: string | null;
```

with:

```ts new=src/records/things.ts
  service_provider_logo: string | null;
  /** Where a service request is emailed. */
  service_provider_email: string | null;
  tag_uid: string | null;
```

Replace:

```ts old=src/records/things.ts
  registered_at: number | null;
};

export type VisitCard = { summary: string; work_done: string[]; parts: string[]; follow_up: string };
```

with:

```ts new=src/records/things.ts
  registered_at: number | null;
  /** The owner's latest service request, so their pages can say it was sent. */
  last_request_at: number | null;
};

export type VisitCard = { summary: string; work_done: string[]; parts: string[]; follow_up: string };

/** What a service request records: the message, the contact details the owner shared, and who it went to. */
export type RequestCard = { message: string; name: string; email: string; phone: string; to_provider_id: string; to_provider_name: string };
```

Replace:

```ts old=src/records/things.ts
  card: Partial<VisitCard>;
```

with:

```ts new=src/records/things.ts
  card: Partial<VisitCard & RequestCard>;
```

Replace:

```ts old=src/records/things.ts
    sp.logo AS service_provider_logo, cp.name AS installed_by,
```

with:

```ts new=src/records/things.ts
    sp.logo AS service_provider_logo, sp.contact_email AS service_provider_email, cp.name AS installed_by,
```

Replace:

```ts old=src/records/things.ts
    (SELECT created_at FROM logs WHERE thing_id = t.id AND type = 'warranty_registered') AS registered_at
```

with:

```ts new=src/records/things.ts
    (SELECT created_at FROM logs WHERE thing_id = t.id AND type = 'warranty_registered') AS registered_at,
    (SELECT max(created_at) FROM logs WHERE thing_id = t.id AND type = 'service_request') AS last_request_at
```

Replace:

```ts old=src/records/things.ts
 * The entries this access may see, newest first. The owner sees every entry. A provider sees its
 * own entries only, so a second provider never sees the first one's work (spec section 7).
```

with:

```ts new=src/records/things.ts
 * The entries this access may see, newest first. The owner sees every entry. A provider sees its
 * own entries and the service requests sent to it, so a second provider never sees the first
 * one's work (spec section 7).
```

and replace:

```ts old=src/records/things.ts
       WHERE l.thing_id = ?1 AND (?2 IS NULL OR l.author_provider_id = ?2)
```

with:

```ts new=src/records/things.ts
       WHERE l.thing_id = ?1 AND (?2 IS NULL OR l.author_provider_id = ?2
         OR (l.type = 'service_request' AND json_extract(l.card, '$.to_provider_id') = ?2))
```

- [x] **Step 5: Add the request page**

```tsx file=src/records/request.tsx
// Scene 4, request service (spec section 8.5): the owner sends the provider that holds the
// system's service button a request by email, and the request joins the system's history.

import { Hono } from "hono";
import type { Context } from "hono";
import { accessFor } from "../access";
import { sendEmail, type Email } from "../email";
import type { AppEnv } from "../env";
import { CallButton, ProviderHeader } from "../pages/brand";
import { formatDate, formatMonth, viewerTimeZone } from "../pages/format";
import { Layout, Stopped } from "../pages/layout";
import { signInLink } from "../signin/routes";
import { signedIn, type SignedIn } from "../signin/session";
import { nextDueAt } from "./due";
import { getThing, type RequestCard, type ThingRecord } from "./things";

export const requestRoutes = new Hono<AppEnv>();

const DAY = 86_400_000;
const MAX_MESSAGE = 1000;
const REQUESTS_PER_DAY = 3;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PHONE = /^[\d\s()+.-]{7,30}$/;

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

function RequestForm(props: { thing: ThingRecord; me: SignedIn; requestId: string; message?: string; phone?: string; error?: string }) {
  const { thing, me } = props;
  return (
    <Layout title="Request service">
      <ProviderHeader name={thing.service_provider_name} logo={thing.service_provider_logo} />
      <h1>Request service</h1>
      <p>{[thing.name, thing.place_label].filter(Boolean).join(", ")}</p>
      {props.error ? <p class="warn">{props.error}</p> : null}
      <form method="post" action={`/s/${thing.id}/request`}>
        <input type="hidden" name="request_id" value={props.requestId} />
        <label>
          What is going on? (optional)
          <textarea name="message" rows={4} maxlength={MAX_MESSAGE}>
            {props.message ?? ""}
          </textarea>
        </label>
        <label>
          Phone number, if you would like a call back (optional)
          <input type="tel" name="phone" value={props.phone ?? ""} maxlength={30} autocomplete="tel" />
        </label>
        <p class="hint">
          {thing.service_provider_name} gets your name ({me.name ?? me.email}), your email address ({me.email}) and this system's details.
        </p>
        <button type="submit">Send request</button>
      </form>
      <p>
        <a href={`/s/${thing.id}`}>Cancel</a>
      </p>
    </Layout>
  );
}

/** The system, its owner, and where the request goes. Otherwise the response for someone who may not ask here. */
async function load(c: Context<AppEnv>) {
  const thing = await getThing(c.env.DB, c.req.param("thingId")!);
  if (!thing) return { response: c.html(<Stopped title="This system was not found." />, 404) };
  const me = await signedIn(c);
  if (!me) return { response: c.redirect(signInLink(`/s/${thing.id}/request`), c.req.method === "GET" ? 302 : 303) };
  const { service_provider_id: providerId, service_provider_email: providerEmail } = thing;
  if (!accessFor(me, { thing }, null).canRequestService || !providerId || !providerEmail) {
    return {
      response: c.html(
        <Stopped title="You cannot request service here.">
          <p>Only the owner of the home can, and only when a service provider looks after the system.</p>
        </Stopped>,
        403,
      ),
    };
  }
  return { thing, me, providerId, providerEmail };
}

/** " (about 7 years old)" after a year made, or nothing for this year and for anything that is not a year. */
function ageNote(yearMade: string): string {
  const age = new Date().getUTCFullYear() - Number(yearMade);
  return age > 0 ? ` (about ${age} ${age === 1 ? "year" : "years"} old)` : "";
}

/** The email the provider gets (spec section 8.5, step 3): text and one link, with the owner as the reply-to address. */
async function requestEmail(
  c: Context<AppEnv>,
  r: { thing: ThingRecord; me: SignedIn; providerId: string; providerEmail: string; message: string; phone: string },
): Promise<Email> {
  const { thing, me } = r;
  const timeZone = viewerTimeZone(c);
  // Only this provider's own last visit is quoted, so one provider's work never reaches another.
  const last = await c.env.DB.prepare(
    `SELECT card, created_at FROM logs WHERE thing_id = ? AND type = 'visit' AND author_provider_id = ?
     ORDER BY created_at DESC, rowid DESC LIMIT 1`,
  )
    .bind(thing.id, r.providerId)
    .first<{ card: string; created_at: number }>();
  const due = nextDueAt(thing);
  const name = me.name ?? me.email;
  const details = thing.fields
    .filter((field) => thing.details[field.key])
    .map((field) => `${field.label}: ${thing.details[field.key]}${field.key === "year_made" ? ageNote(thing.details[field.key]) : ""}`);

  const lines = [
    `${name} asked for service on this system.`,
    "",
    `Message: ${r.message || "None."}`,
    "",
    `Name: ${name}`,
    `Email: ${me.email}`,
    ...(r.phone ? [`Phone: ${r.phone}`] : []),
    "",
    `System: ${thing.name}`,
    ...details,
    `Home: ${thing.place_label || "No name given"}`,
    last ? `Last visit: ${formatDate(last.created_at, timeZone, false)}. ${JSON.parse(last.card).summary ?? ""}`.trim() : "Last visit: none recorded.",
    ...(due === null ? [] : [`Next tune-up due: ${formatMonth(due, timeZone)}`]),
    "",
    "Open the system, with its photo:",
    `${new URL(c.req.url).origin}/s/${thing.id}`,
    "",
    `Reply to this email to answer ${name}.`,
  ];
  return {
    to: r.providerEmail,
    subject: `Service request: ${[thing.name, thing.place_label].filter(Boolean).join(", ")}`,
    text: lines.join("\n"),
    replyTo: me.email,
  };
}

requestRoutes.get("/s/:thingId/request", async (c) => {
  const loaded = await load(c);
  if ("response" in loaded) return loaded.response;
  return c.html(<RequestForm thing={loaded.thing} me={loaded.me} requestId={crypto.randomUUID()} />);
});

requestRoutes.post("/s/:thingId/request", async (c) => {
  const loaded = await load(c);
  if ("response" in loaded) return loaded.response;
  const { thing, me, providerId } = loaded;

  const body = await c.req.parseBody();
  const requestId = text(body.request_id);
  const message = text(body.message);
  const phone = text(body.phone);
  /** The form again, with what was typed. A new id makes the next try a new request. */
  const again = (error: string, status: 400 | 502, id = requestId) =>
    c.html(<RequestForm thing={thing} me={me} requestId={id} message={message} phone={phone} error={error} />, status);

  if (!UUID.test(requestId)) return again("That form was not complete. Send it again.", 400, crypto.randomUUID());
  if (message.length > MAX_MESSAGE) return again("The message can be up to 1,000 letters.", 400);
  if (phone && !PHONE.test(phone)) return again("The phone number should be digits, like 714 555 0100.", 400);

  // The request's id becomes the entry's id, so a second press of Send finds the first entry.
  const sentAlready = await c.env.DB.prepare("SELECT 1 FROM logs WHERE id = ? AND thing_id = ?").bind(requestId, thing.id).first();
  if (sentAlready) return c.redirect(`/s/${thing.id}`, 303);

  // Spec section 11: at most 3 requests per system per day, counted in the database.
  // ponytail: counted before the email goes, so two different requests sent in the same instant
  // can both pass. Only the owner can send them. Count inside the insert if that ever matters.
  const recent = await c.env.DB.prepare("SELECT count(*) AS n FROM logs WHERE thing_id = ? AND type = 'service_request' AND created_at > ?")
    .bind(thing.id, Date.now() - DAY)
    .first<{ n: number }>();
  if (recent!.n >= REQUESTS_PER_DAY) {
    return c.html(
      <Layout title="Too many requests today">
        <h1>This system has had {REQUESTS_PER_DAY} requests in the last day.</h1>
        <p>To reach {thing.service_provider_name} sooner, call them.</p>
        <div class="actions">
          <CallButton phone={thing.service_provider_phone} />
        </div>
        <p>
          <a href={`/s/${thing.id}`}>Back to the system</a>
        </p>
      </Layout>,
      429,
    );
  }

  // The email goes first. If it fails, nothing is recorded, so the history never shows a request
  // the provider did not get. Two presses in the same instant carry the same key, so the email
  // service sends one.
  const email = await requestEmail(c, { ...loaded, message, phone });
  if (!(await sendEmail(c.env, { ...email, idempotencyKey: `request-${requestId}` }))) {
    return again(`The request could not be sent. Try again in a moment, or call ${thing.service_provider_name}.`, 502, crypto.randomUUID());
  }

  const card: RequestCard = {
    message,
    name: me.name ?? "",
    email: me.email,
    phone,
    to_provider_id: providerId,
    to_provider_name: thing.service_provider_name ?? "",
  };
  await c.env.DB.prepare(
    `INSERT INTO logs (id, thing_id, type, author_person_id, card, verified_on_site, created_at)
     VALUES (?, ?, 'service_request', ?, ?, 0, ?)
     ON CONFLICT (id) DO NOTHING`,
  )
    .bind(requestId, thing.id, me.personId, JSON.stringify(card), Date.now())
    .run();
  return c.redirect(`/s/${thing.id}`, 303);
});
```

In `src/index.tsx`, replace:

```tsx old=src/index.tsx
import { photoRoutes } from "./records/photos";
```

with:

```tsx new=src/index.tsx
import { photoRoutes } from "./records/photos";
import { requestRoutes } from "./records/request";
```

and replace:

```tsx old=src/index.tsx
app.route("/", handoffRoutes);
```

with:

```tsx new=src/index.tsx
app.route("/", handoffRoutes);
app.route("/", requestRoutes);
```

- [x] **Step 6: Show the button, the sent line and the request in the history**

In `src/records/system.tsx`, replace:

```tsx old=src/records/system.tsx
      {log.card.summary ? <p>{log.card.summary}</p> : null}
```

with:

```tsx new=src/records/system.tsx
      {log.type === "service_request" ? (
        <>
          <p>Sent to {log.card.to_provider_name}.</p>
          {log.card.message ? <p>{log.card.message}</p> : null}
          <p>From {[log.card.name, log.card.email, log.card.phone].filter(Boolean).join(", ")}</p>
        </>
      ) : null}
      {log.card.summary ? <p>{log.card.summary}</p> : null}
```

Replace:

```tsx old=src/records/system.tsx
/** Next due, and for a new install the install and warranty lines (spec sections 8.4 and 8.6). */
```

with:

```tsx new=src/records/system.tsx
/** "Service request sent to [provider] on [date]", until a visit follows it (spec section 8.5, step 4). */
export function RequestSent(props: { thing: ThingRecord; timeZone: string }) {
  const { thing } = props;
  if (thing.last_request_at === null || (thing.last_visit_at !== null && thing.last_visit_at > thing.last_request_at)) return null;
  return (
    <p class="ok">
      Service request sent to {thing.service_provider_name ?? "your provider"} on {formatDate(thing.last_request_at, props.timeZone, false)}.
    </p>
  );
}

/** Next due, and for a new install the install and warranty lines (spec sections 8.4 and 8.6). */
```

and replace:

```tsx old=src/records/system.tsx
      {access.view === "owner" ? (
        <div class="actions">
          <CallButton phone={thing.service_provider_phone} />
        </div>
      ) : null}
```

with:

```tsx new=src/records/system.tsx
      {access.canRequestService ? (
        <>
          <RequestSent thing={thing} timeZone={props.timeZone} />
          <div class="actions">
            <CallButton phone={thing.service_provider_phone} />
            <a class="button" href={`/s/${thing.id}/request`}>
              Request service
            </a>
          </div>
        </>
      ) : null}
```

In `src/records/home.tsx`, replace:

```tsx old=src/records/home.tsx
import { DueLine } from "./system";
```

with:

```tsx new=src/records/home.tsx
import { DueLine, RequestSent } from "./system";
```

and replace:

```tsx old=src/records/home.tsx
      {thing.service_provider_name ? <p>Looked after by {thing.service_provider_name}.</p> : null}
```

with:

```tsx new=src/records/home.tsx
      {thing.service_provider_name ? <p>Looked after by {thing.service_provider_name}.</p> : null}
      <RequestSent thing={thing} timeZone={timeZone} />
      <div class="actions">
        <a class="button" href={`/s/${thing.id}/request`}>
          Request service
        </a>
      </div>
```

- [x] **Step 7: Run everything**

Run: `npm test && npm run typecheck`

Expected: 27 test files and 298 tests passed, and the type check prints no errors.

- [x] **Step 8: Commit**

```bash
git add src/email.ts src/records/request.tsx src/records/things.ts src/records/system.tsx src/records/home.tsx src/index.tsx test/request.test.ts test/email.test.ts
git commit -m "Add Request service: the form, the email to the provider, and the entry"
```

---

### Task 6: The office page, and the scenes end to end

**Changed during execution (2026-12-04).** The task review found that the office page and the front page each decided for themselves who is a provider's member, which goes against the rule that one place decides access. Both now ask `worksForProvider` in `src/access.ts`. The review also found that the test for "nothing from another provider" could not catch a leak in the due list, because the other provider's system was never due. It is due now. The code blocks below show the code as first written.

A provider's member gets one page: what is due in the next 60 days, and the provider's homes with a button to invite a homeowner (Stage 0 spec sections 8.7 and 9). Then one test walks scenes 3, 4 and 5 through the real routes.

**Files:**
- Create: `src/records/provider.tsx`, `test/provider.test.ts`
- Modify: `src/records/things.ts`, `src/records/system.tsx`, `src/index.tsx`, `test/scenes.test.ts`

**Interfaces:**
- Consumes: `SELECT_THINGS` and `toThing` (Task 3), `POST /places/:id/invite` and `Stopped` (Task 4), `emailsTo` (Task 4), everything in Task 5.
- Produces:
  - `thingsServicedBy(db: D1Database, providerId: string): Promise<ThingRecord[]>` in `src/records/things.ts`.
  - `dueSoon(things: ThingRecord[], now: number)` in `src/records/provider.tsx`, and `providerRoutes` with `GET /provider`.
  - The front page sends a provider's member to `/provider`.

- [x] **Step 1: Write the failing tests**

```ts file=test/provider.test.ts
// Spec sections 8.7 and 9: the office page, with what is due in the next 60 days and the provider's homes.

import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { formatDate, formatMonth } from "../src/pages/format";
import { addMonths } from "../src/records/due";
import { Browser, signedInAs } from "./browser";
import { FURNACE_V2, OTHER_V2, addPerson, addProvider, addProviderWithThing, addThing } from "./seed";

const DAY = 86_400_000;

/** A provider with a tech and an office member. `add` sets up a furnace at a new home. */
async function office() {
  const providerId = await addProvider("Demo Heating & Air");
  const tech = await addPerson({ id: providerId, role: "tech" });
  const member = await addPerson({ id: providerId, role: "owner" });
  const add = (thing: { createdAt?: number; newInstall?: boolean; kindId?: string; ownerId?: string } = {}) =>
    addThing({ providerId, techId: tech.id, kindId: FURNACE_V2, ...thing });
  const page = async () => (await (await signedInAs(member.id)).get("/provider")).text();
  return { providerId, techId: tech.id, memberId: member.id, add, page };
}

/** The part of the office page that lists what is due. */
const dueList = (page: string) => page.slice(page.indexOf("Due in the next 60 days"), page.indexOf("<h2>Homes</h2>"));

describe("the office page, by who is looking (spec section 9)", () => {
  it("sends a visitor to sign in, and tells someone who works for no provider that the page is not theirs", async () => {
    const anonymous = await new Browser().get("/provider");
    expect(anonymous.status).toBe(302);
    expect(anonymous.headers.get("location")).toBe("/signin?next=%2Fprovider");

    const res = await (await signedInAs((await addPerson()).id)).get("/provider");
    expect(res.status).toBe(403);
    expect(await res.text()).toContain("This page is for service providers.");
  });

  it("is where the front page sends a provider's member, and the tech's system page links to it", async () => {
    const shop = await office();
    const home = await shop.add();
    const tech = await signedInAs(shop.techId);
    expect((await tech.get("/")).headers.get("location")).toBe("/provider");
    expect(await (await tech.get(`/s/${home.thingId}`)).text()).toContain('<a href="/provider">Homes and what is due</a>');
  });
});

describe("due in the next 60 days (spec section 8.7)", () => {
  it("lists tune-ups due within 60 days or already past, soonest first, and leaves out the rest", async () => {
    const shop = await office();
    const now = Date.now();
    const soon = await shop.add({ createdAt: now - 330 * DAY });
    const overdue = await shop.add({ createdAt: now - 400 * DAY });
    const later = await shop.add({ createdAt: now - 100 * DAY });
    const noInterval = await shop.add({ kindId: OTHER_V2, createdAt: now - 400 * DAY });

    const list = dueList(await shop.page());
    expect(list).toContain(`tune-up was due in ${formatMonth(addMonths(now - 400 * DAY, 12), "UTC")}`);
    expect(list).toContain(`tune-up due in ${formatMonth(addMonths(now - 330 * DAY, 12), "UTC")}`);
    expect(list.indexOf(overdue.thingId)).toBeGreaterThan(-1);
    expect(list.indexOf(overdue.thingId)).toBeLessThan(list.indexOf(soon.thingId));
    expect(list).not.toContain(later.thingId);
    expect(list).not.toContain(noInterval.thingId);
  });

  it("lists a new install's warranty registration until it is marked registered", async () => {
    const shop = await office();
    const now = Date.now();
    const fresh = await shop.add({ newInstall: true, createdAt: now - 10 * DAY });
    const late = await shop.add({ newInstall: true, createdAt: now - 70 * DAY });

    let list = dueList(await shop.page());
    expect(list).toContain(`warranty registration due by ${formatDate(now + 50 * DAY, "UTC", false)}`);
    expect(list).toContain(`warranty registration was due by ${formatDate(now - 10 * DAY, "UTC", false)}`);
    expect(list).toContain(fresh.thingId);

    await env.DB.prepare(
      `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, verified_on_site, created_at)
       VALUES (?, ?, 'warranty_registered', ?, ?, '{}', 0, ?)`,
    )
      .bind(crypto.randomUUID(), fresh.thingId, shop.techId, shop.providerId, now)
      .run();
    list = dueList(await shop.page());
    expect(list).not.toContain(fresh.thingId);
    expect(list).toContain(late.thingId);
  });

  it("says so when nothing is due", async () => {
    const shop = await office();
    await shop.add();
    expect(await shop.page()).toContain("Nothing is due in the next 60 days.");
  });
});

describe("the provider's homes (spec section 9)", () => {
  it("lists its homes with their systems, an invite button where nobody has claimed, and no other provider's homes", async () => {
    const shop = await office();
    const unclaimed = await shop.add();
    const claimed = await shop.add({ ownerId: (await addPerson()).id });
    const others = await addProviderWithThing();

    const page = await shop.page();
    expect(page).toContain("<h1>Demo Heating &amp; Air</h1>");
    expect(page).toContain("12 Oak Street");
    expect(page).toContain(`<a href="/s/${unclaimed.thingId}">Furnace</a>`);
    expect(page).toContain(`action="/places/${unclaimed.placeId}/invite"`);
    expect(page).toContain("Invite the homeowner");
    expect(page).toContain("Claimed by the homeowner.");
    expect(page).not.toContain(`/places/${claimed.placeId}/invite`);
    expect(page).not.toContain(others.thingId);
    expect(page).not.toContain(others.placeId);
  });

  it("says so when the provider has no homes yet", async () => {
    const providerId = await addProvider();
    const member = await addPerson({ id: providerId, role: "owner" });
    expect(await (await (await signedInAs(member.id)).get("/provider")).text()).toContain("No homes yet.");
  });
});
```

In `test/scenes.test.ts`, replace:

```ts old=test/scenes.test.ts
// Spec section 13: scenes 1 and 2 end to end through the real routes, with the simulator playing
// the tag and the sign-in code read from the printed email.

import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BASE, Browser, codeSentTo } from "./browser";
import { addPerson, addProvider } from "./seed";
```

with:

```ts new=test/scenes.test.ts
// Spec section 13: the scenes end to end through the real routes, with the simulator playing the
// tag, and sign-in codes, invites and service requests read from the printed emails.

import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { simulateTap } from "../src/tags/simulator";
import { BASE, Browser, codeSentTo, emailsTo, signedInAs } from "./browser";
import { FURNACE_V2, addBlankTag, addPerson, addProvider } from "./seed";
```

Then add this block to the end of `test/scenes.test.ts`. Replace:

```ts old=test/scenes.test.ts
    expect(log!.ms).toBeGreaterThanOrEqual(0);
  });
});
```

with:

```ts new=test/scenes.test.ts
    expect(log!.ms).toBeGreaterThanOrEqual(0);
  });
});

describe("the homeowner side end to end (scenes 3 to 5)", () => {
  it("a tech hands a new install over by email, the homeowner claims it and asks for service, and the office sees it all", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const providerId = await addProvider("Demo Heating & Air");
    const tech = await addPerson({ id: providerId, role: "tech" }, "Demo tech");
    const officeMember = await addPerson({ id: providerId, role: "owner" }, "Demo office");
    const officeEmail = (await env.DB.prepare("SELECT contact_email FROM providers WHERE id = ?").bind(providerId).first<{ contact_email: string }>())!
      .contact_email;
    const pat = "pat@example.com";

    // Scene 1, shortened: the tech sets up a new install and types the homeowner's email.
    const techPhone = await signedInAs(tech.id);
    const uid = await addBlankTag();
    await techPhone.get((await simulateTap(env, BASE, uid))!);
    const photo = await techPhone.send("/photos", {
      method: "POST",
      body: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 9, 9]),
      headers: { "content-type": "image/jpeg", origin: BASE },
    });
    const setUp = await techPhone.post(`/setup/${uid}`, {
      kind_id: FURNACE_V2,
      field_manufacturer: "Lennox",
      field_model: "EL296V",
      unit_photo_id: (await photo.json<{ id: string }>()).id,
      label_photo_id: "",
      place: "new",
      new_place_label: "40 Elm Road",
      owner_email: pat,
      new_install: "1",
    });
    expect(await (await techPhone.get(setUp.headers.get("location")!)).text()).toContain(`Invite emailed to ${pat}.`);

    // Scene 3: the homeowner opens the emailed link on their own phone, and signs in for the first time.
    const claimLink = emailsTo(logSpy, pat)[0].text.match(/http:\/\/localhost(\/claim\/[0-9A-F]{64})/)![1];
    const homePhone = new Browser();
    expect(await (await homePhone.get(claimLink)).text()).toContain("Demo Heating &amp; Air put a smart tag on your furnace.");
    expect((await homePhone.post(claimLink, {})).headers.get("location")).toBe(`/signin?next=${encodeURIComponent(claimLink)}`);
    await homePhone.post("/signin", { email: pat, next: claimLink });
    const coded = await homePhone.post("/signin/code", { email: pat, code: codeSentTo(logSpy, pat), next: claimLink });
    expect(coded.headers.get("location")).toBe(`/signin/name?next=${encodeURIComponent(claimLink)}`);
    expect((await homePhone.post("/signin/name", { name: "Pat Lee", next: claimLink })).headers.get("location")).toBe(claimLink);
    expect((await homePhone.post(claimLink, {})).headers.get("location")).toBe("/home");

    const home = await (await homePhone.get("/home")).text();
    expect(home).toContain("40 Elm Road");
    expect(home).toContain("Lennox EL296V");
    const systemPage = home.match(/href="(\/s\/[0-9a-f-]{36})"/)![1];
    const system = await (await homePhone.get(systemPage)).text();
    expect(system).toContain("Installed by Demo Heating &amp; Air on");
    expect(system).toContain("Warranty registration due by");
    expect(system).toContain("Tag placed</strong>");

    // A tap by the owner lands on the system and its history, not on a list of homes.
    expect((await homePhone.get((await simulateTap(env, BASE, uid))!)).headers.get("location")).toBe(systemPage);

    // Scene 4: the homeowner asks for service, and the office gets an email it can reply to.
    const form = await (await homePhone.get(`${systemPage}/request`)).text();
    const requestId = form.match(/name="request_id" value="([^"]+)"/)![1];
    await homePhone.post(`${systemPage}/request`, { request_id: requestId, message: "The furnace is short cycling.", phone: "" });
    const request = emailsTo(logSpy, officeEmail)[0];
    expect(request.subject).toBe("Service request: Furnace, 40 Elm Road");
    expect(request.text).toContain("The furnace is short cycling.");
    expect(request.replyTo).toBe(pat);
    expect(await (await homePhone.get("/home")).text()).toContain("Service request sent to Demo Heating &amp; Air on");

    // Scene 5: the office sees the warranty registration falling due, the claimed home and the request.
    const officeLaptop = await signedInAs(officeMember.id);
    expect((await officeLaptop.get("/")).headers.get("location")).toBe("/provider");
    const officePage = await (await officeLaptop.get("/provider")).text();
    expect(officePage).toContain("warranty registration due by");
    expect(officePage).toContain("40 Elm Road");
    expect(officePage).toContain("Claimed by the homeowner.");
    expect(await (await officeLaptop.get(systemPage)).text()).toContain("The furnace is short cycling.");

    // Anyone else who taps the same tag sees the public card, and nothing private.
    const stranger = new Browser();
    await stranger.get((await simulateTap(env, BASE, uid))!);
    const card = await (await stranger.get(systemPage)).text();
    expect(card).toContain("Your home? Ask Demo Heating &amp; Air to send you an invite.");
    expect(card).not.toContain("short cycling");
    expect(card).not.toContain("40 Elm Road");
    expect(card).not.toContain(pat);
  });
});
```

- [x] **Step 2: Run the tests to see them fail**

Run: `npx vitest run test/provider.test.ts test/scenes.test.ts`

Expected: every test in `test/provider.test.ts` fails, because `/provider` answers 404 and the front page sends everyone to `/home`. The new scene test fails at the line that expects the office member to land on `/provider`. The older scene test passes.

- [x] **Step 3: Read the systems a provider looks after**

Add to the end of `src/records/things.ts`. Replace:

```ts old=src/records/things.ts
    .bind(personId)
    .all<RecentPlace>();
  return results;
}
```

with:

```ts new=src/records/things.ts
    .bind(personId)
    .all<RecentPlace>();
  return results;
}

/** Every system whose service button this provider holds, newest first (spec section 8.7). */
export async function thingsServicedBy(db: D1Database, providerId: string): Promise<ThingRecord[]> {
  // ponytail: reads all of them in one query. Right for hundreds of systems. Past a few thousand,
  // move the due dates into the query and read only what is due.
  const { results } = await db
    .prepare(`${SELECT_THINGS} WHERE t.service_provider_id = ? ORDER BY t.created_at DESC, t.rowid DESC`)
    .bind(providerId)
    .all<ThingRow>();
  return results.map(toThing);
}
```

- [x] **Step 4: Add the office page**

```tsx file=src/records/provider.tsx
// Scene 5, the office page (spec sections 8.7 and 9): what is due in the next 60 days, and the
// provider's homes with the invite action.

import { Hono } from "hono";
import type { AppEnv } from "../env";
import { formatDate, formatMonth, viewerTimeZone } from "../pages/format";
import { Layout, Stopped } from "../pages/layout";
import { signInLink } from "../signin/routes";
import { signedIn } from "../signin/session";
import { nextDueAt, warrantyDueAt } from "./due";
import { thingsServicedBy, type ThingRecord } from "./things";

export const providerRoutes = new Hono<AppEnv>();

const DAY = 86_400_000;
const DUE_WINDOW_DAYS = 60;

type Due = { thing: ThingRecord; at: number; what: "tune-up" | "warranty" };

/** Tune-ups due within 60 days or already past, and warranty registrations due in that window, soonest first. */
export function dueSoon(things: ThingRecord[], now: number): Due[] {
  const until = now + DUE_WINDOW_DAYS * DAY;
  const due: Due[] = [];
  for (const thing of things) {
    const tuneUp = nextDueAt(thing);
    if (tuneUp !== null && tuneUp <= until) due.push({ thing, at: tuneUp, what: "tune-up" });
    const warranty = warrantyDueAt(thing);
    if (warranty !== null && warranty <= until) due.push({ thing, at: warranty, what: "warranty" });
  }
  return due.sort((a, b) => a.at - b.at);
}

providerRoutes.get("/provider", async (c) => {
  const me = await signedIn(c);
  if (!me) return c.redirect(signInLink("/provider"), 302);
  if (!me.providerId) {
    return c.html(
      <Stopped title="This page is for service providers.">
        <p>If you own a home, your systems are on the home page.</p>
      </Stopped>,
      403,
    );
  }

  // Both lists are picked by this person's own provider, so nothing here belongs to anyone else.
  const provider = await c.env.DB.prepare("SELECT name FROM providers WHERE id = ?").bind(me.providerId).first<{ name: string }>();
  const things = await thingsServicedBy(c.env.DB, me.providerId);
  // ponytail: every home on one page. Add paging when a provider passes a few hundred homes.
  const { results: homes } = await c.env.DB.prepare(
    "SELECT id, label, owner_person_id, created_at FROM places WHERE created_by_provider_id = ? ORDER BY created_at DESC, rowid DESC",
  )
    .bind(me.providerId)
    .all<{ id: string; label: string | null; owner_person_id: string | null; created_at: number }>();

  const timeZone = viewerTimeZone(c);
  const now = Date.now();
  const due = dueSoon(things, now);
  const systemsAt = new Map<string, ThingRecord[]>();
  for (const thing of things) systemsAt.set(thing.place_id, [...(systemsAt.get(thing.place_id) ?? []), thing]);
  const name = provider?.name ?? "Your provider";

  return c.html(
    <Layout title={name}>
      <h1>{name}</h1>

      <h2>Due in the next 60 days</h2>
      {due.length === 0 ? <p>Nothing is due in the next 60 days.</p> : null}
      <ul>
        {due.map(({ thing, at, what }) => (
          <li class={at < now ? "warn" : undefined}>
            <a href={`/s/${thing.id}`}>
              {thing.name}, {thing.place_label || "home without a name"}
            </a>
            :{" "}
            {what === "warranty"
              ? `warranty registration ${at < now ? "was due" : "due"} by ${formatDate(at, timeZone, false)}`
              : `tune-up ${at < now ? "was due" : "due"} in ${formatMonth(at, timeZone)}`}
          </li>
        ))}
      </ul>

      <h2>Homes</h2>
      {homes.length === 0 ? <p>No homes yet. Tap a blank tag to set up the first system.</p> : null}
      {homes.map((home) => (
        <div class="entry">
          <p>
            <strong>{home.label || `Home added ${formatDate(home.created_at, timeZone, false)}`}</strong>
          </p>
          <p>
            {(systemsAt.get(home.id) ?? []).map((thing, i) => (
              <>
                {i ? ", " : ""}
                <a href={`/s/${thing.id}`}>{thing.name}</a>
              </>
            ))}
          </p>
          {home.owner_person_id ? (
            <p class="ok">Claimed by the homeowner.</p>
          ) : (
            <form method="post" action={`/places/${home.id}/invite`}>
              <label>
                Homeowner's email (optional)
                <input type="email" name="email" maxlength={254} autocomplete="off" />
              </label>
              <button type="submit">Invite the homeowner</button>
            </form>
          )}
        </div>
      ))}

      <p class="hint">
        Signed in as {me.email}. <a href={signInLink("/provider")}>Sign out</a>
      </p>
    </Layout>,
  );
});
```

- [x] **Step 5: Mount it, send members to it, and link to it from the tech's system page**

In `src/index.tsx`, replace:

```tsx old=src/index.tsx
import { photoRoutes } from "./records/photos";
import { requestRoutes } from "./records/request";
```

with:

```tsx new=src/index.tsx
import { photoRoutes } from "./records/photos";
import { providerRoutes } from "./records/provider";
import { requestRoutes } from "./records/request";
```

Replace:

```tsx old=src/index.tsx
  // A signed-in person goes to their own page.
  if (await signedIn(c)) return c.redirect("/home", 302);
```

with:

```tsx new=src/index.tsx
  // A signed-in person goes to their own page: the office page for a provider's member, their systems for anyone else.
  const me = await signedIn(c);
  if (me) return c.redirect(me.providerId ? "/provider" : "/home", 302);
```

and replace:

```tsx old=src/index.tsx
app.route("/", requestRoutes);
```

with:

```tsx new=src/index.tsx
app.route("/", requestRoutes);
app.route("/", providerRoutes);
```

In `src/records/system.tsx`, replace:

```tsx old=src/records/system.tsx
      {access.canLog ? <script src="/photo.js" defer></script> : null}
```

with:

```tsx new=src/records/system.tsx
      {access.view === "provider" ? (
        <p>
          <a href="/provider">Homes and what is due</a>
        </p>
      ) : null}
      {access.canLog ? <script src="/photo.js" defer></script> : null}
```

- [x] **Step 6: Run everything**

Run: `npm test && npm run typecheck`

Expected: 28 test files and 306 tests passed, and the type check prints no errors.

- [x] **Step 7: Commit**

```bash
git add src/records/provider.tsx src/records/things.ts src/records/system.tsx src/index.tsx test/provider.test.ts test/scenes.test.ts
git commit -m "Add the office page with its due list and homes, and test scenes 3 to 5 end to end"
```

---

### Task 7: The demo's own address and sender, deploy, check on the phones, measure and merge

This task changes things outside this computer. Each step that does so needs the founder's yes at the time. The founder does the steps that involve their own accounts, addresses and phone number themselves.

**Files:**
- Modify: `wrangler.jsonc`, `worker-configuration.d.ts`, `README.md`, `docs/measurements.md`, `docs/superpowers/plans/2026-11-26-stage-0-roadmap.md`
- Create, if the founder has the file: `public/brand/air-concepts.png`

- [x] **Step 1: Final checks and the security review, before anything is deployed**

Run: `npm test && npm run typecheck`

Expected: 28 test files and 313 tests passed, and the type check prints no errors.

Then ask for the final security review on Fable, covering the whole branch against `main`. It should look hardest at:

- Invites: the token is random and only its hash is stored, a link works once and for 14 days, a newer invite cancels the older one, opening a link changes nothing, two people claiming at once cannot both win, and a member of the provider that created a home cannot claim it.
- The handoff page and `POST /places/:id/invite`: only members of the provider that created the home.
- Request service: only the owner, the limit of 3 a day, what the email carries and to whom, and that a provider sees only requests sent to it.
- The public card: nothing beyond the fixed list of fields, for anyone who is not the owner or a provider with a grant.
- The office page: only this provider's systems and homes.
- Words people type that end up in an email or a page: the home's name, the message, the phone number, the logo's file name.
- Migration 0004.

A small fix that only hardens security is made without asking, written down under this step, and listed in the final report. Anything larger goes to the founder first.

**Fixes made from the final review (2026-12-04).** The review on Fable found no critical fault and one important one, fixed before any deploy. Sending an invite again to a corrected address used to send the same link, so the mistyped address kept a link that could claim the home. A different address now gets a new invite, which cancels the earlier link. The dead-link page gained a sentence for the tech who sent the invite. The office page now asks the access module about each system, so a system whose grant has ended is not listed. These are hardening fixes, made without asking under the founder's standing rule, and listed in the final report.

- [x] **Step 2: Verify the sending domain with Resend (founder)**

In Resend, open Domains and add `mail.trybrownie.com`. If Resend offers a "Sign in to Cloudflare" button, press it so Resend adds its own records. If it does not, copy each record Resend lists into the DNS page for trybrownie.com in Cloudflare, exactly as shown. The records sit under `mail.` only. The Google mail on trybrownie.com is not touched. Wait until Resend shows the domain as Verified.

**Done on 2026-12-04.** Resend shows the domain as Verified, and the lookup below returns the signing record. The Google mail records on trybrownie.com are unchanged.

A second look from the terminal, read-only:

```bash
dig +short TXT resend._domainkey.mail.trybrownie.com
```

Expected: one long line that starts with `"p=`. Resend's own Verified mark is what counts. Do not go on to step 5 until it shows, because every sign-in code depends on this sender.

- [x] **Step 3: Move to Cloudflare's paid plan (founder, a purchase)**

In the Cloudflare dashboard, open Workers & Pages, then Plans, and choose Workers Paid, $5 a month. This is decision 8 of the demo spec. It lifts the 10 ms processor limit that first loads have gone over. It can be cancelled after the meeting.

**Found on 2026-12-04.** The founder's Cloudflare account already has Workers Paid, for another project. The plan covers the whole account, and this login has one account, so nothing was bought.

- [x] **Step 4: The logo, if the founder has it**

Save Air Concepts' logo as `public/brand/air-concepts.png`. The name must be lower case letters, digits and dashes, ending in `.png`, `.svg`, `.jpg`, `.jpeg` or `.webp`. Keep it under about 200 KB and at least 112 pixels tall. If the file has another ending, use that ending here and in step 9.

```bash
git add public/brand/
git commit -m "Add the Air Concepts logo"
```

Without a file, skip this step. Pages then show the provider's name as text, and the logo arrives with plan 2.

**Done on 2026-12-04, with a caution.** The founder supplied the logo as a PNG of 191 by 61 pixels with a clear background. That is below the 112 pixels asked for above, so it will look a little soft on a phone. A larger file replaces it when the founder has one.

- [x] **Step 5: Give the demo its own address and sender**

In `wrangler.jsonc`, replace:

```jsonc old=wrangler.jsonc
    // Resend's test sender. It delivers only to the address the Resend account was created with.
    // Phase 3b replaces it with an address on brownietag.com.
```

with:

```jsonc new=wrangler.jsonc
    // Resend's test sender. It delivers only to the address the Resend account was created with.
    // Tests and runs on this computer keep it, and send nothing. The demo has its own sender below.
```

and replace:

```jsonc old=wrangler.jsonc
    "demo": {
      "vars": {
        "ENV": "demo",
        "TAP_PASS_MINUTES": "30",
        "EMAIL_FROM": "Brownie <onboarding@resend.dev>"
      },
```

with:

```jsonc new=wrangler.jsonc
    "demo": {
      // The demo's own address. The workers.dev address stays on beside it, so older links keep working.
      "routes": [{ "pattern": "demo.trybrownie.com", "custom_domain": true }],
      "workers_dev": true,
      "vars": {
        "ENV": "demo",
        "TAP_PASS_MINUTES": "30",
        // A sender on the founder's own domain, verified with Resend, so email reaches any address.
        "EMAIL_FROM": "Brownie <hello@mail.trybrownie.com>"
      },
```

Then regenerate the types file, which records the settings, and check:

```bash
npm run types
npm test && npm run typecheck
npx wrangler deploy --env demo --dry-run
```

Expected: `worker-configuration.d.ts` now lists both senders for `EMAIL_FROM`. 28 test files and 313 tests pass. The dry run uploads nothing and ends with a list that shows `env.EMAIL_FROM ("Brownie <hello@mail.trybrownie.com>")`.

```bash
git add wrangler.jsonc worker-configuration.d.ts
git commit -m "Give the demo its own address and its own email sender"
```

- [x] **Step 6: Check the demo database before changing it (read-only)**

```bash
npx wrangler d1 time-travel info DB --env demo
npx wrangler d1 execute DB --env demo --remote --command "SELECT name FROM providers"
```

Expected: a bookmark, which is a point the database can be restored to. Note it in the conversation. The second command lists one provider.

- [x] **Step 7: Apply migration 0004 to the demo database (with the founder's yes)**

```bash
npx wrangler d1 migrations apply DB --env demo --remote
```

Expected: lists `0004_homeowner.sql`, asks for confirmation, and reports it applied. It only adds a table and a column. If it fails, nothing changed, so report the error and stop.

- [x] **Step 8: Deploy, and check both addresses (with the founder's yes)**

```bash
npm run deploy:demo
```

Expected: the output names both `tap-demo.peter-hyung-cho.workers.dev` and `demo.trybrownie.com (custom domain)`. The first deploy to a new address also makes its DNS record and certificate, which can take a few minutes.

```bash
curl -sS -o /dev/null -w "%{http_code}\n" https://demo.trybrownie.com/
curl -sS -o /dev/null -w "%{http_code}\n" https://tap-demo.peter-hyung-cho.workers.dev/
curl -sSI https://demo.trybrownie.com/ | grep -i x-robots-tag
```

Expected: `200`, `200`, and `x-robots-tag: noindex`. If the first one cannot connect yet, wait five minutes and try again. If Wrangler refuses the address because a DNS record named `demo` already exists, or because it cannot find trybrownie.com in this Cloudflare account, stop and tell the founder. Do not delete DNS records.

- [x] **Step 9: Give the demo provider a phone number and its logo (founder)**

The founder runs this in their own terminal, with a number they can answer in place of the one shown. Leave out `, logo = 'air-concepts.png'` if step 4 was skipped.

```bash
npx wrangler d1 execute DB --env demo --remote --command "UPDATE providers SET phone = '(714) 555-0100', logo = 'air-concepts.png'"
```

Expected: one row changed. The demo has one provider.

**Changed on 2026-12-04.** The founder gave the number in the conversation and asked for it to be used, so the command is run from the conversation with the founder's yes, with the number written as (area code) and seven digits and no extension. The number is not written into this repository.

- [x] **Step 10: The check on the phones (founder)**

Sign-in is per address, so every device signs in once more on `demo.trybrownie.com`. The founder plays three people: the tech on the iPhone with their main address, the office on the computer with the `+office` address, and the homeowner in a private window on the computer with any third address of their own.

On the computer, open `https://demo.trybrownie.com/sim`, unlock it, press "New blank tag", then "Tap", so its code is on screen.

1. **Tech, on the iPhone.** Record the iOS version from Settings, General, About. Scan the code and sign in. Record whether the code email arrived in the inbox or in spam, and whether the phone offered to fill the code in.
2. Set the tag up: Furnace, a model, a filter size, a photo of anything, "A new home" with a name, the homeowner's address in "Homeowner's email", and "This is a new install" ticked. Press "Confirm setup". Expected: "Hand it to the homeowner", "Invite emailed to" that address, a code, and "Done".
3. **Homeowner, in the private window.** Open the invite email. Record inbox or spam, and whether the logo or the provider's name shows. Press "See your home's systems". Expected: "Is this your home?" with the provider's name and nothing about the home. Press "This is my home", sign in with the emailed code, give a name, and press "This is my home" again. Expected: "Your systems" with one card.
4. Open the card. Expected: the logo or the provider's name at the top, "Installed by", "Warranty registration due by", "Not working?", a "Call" button showing the number, "Request service", and "Tag placed" in the history. On a phone, "Call" should offer to dial.
5. Press "Request service", type a message and send it. Expected: back on the system page with "Service request sent to" the provider, and the request in the history.
6. **Office, on the computer, signed in with the `+office` address.** Expected: the email "Service request: Furnace," and the home's name has arrived. Press Reply in the mail program: the homeowner's address should be in the To line. Then open `https://demo.trybrownie.com/`. Expected: the provider's page, with the warranty registration under "Due in the next 60 days" and the home marked "Claimed by the homeowner."
7. **A stranger.** On the computer press "Tap" again and open the link in a second private window. Expected: the public card. It has the provider, the Call button, the kind, model and filter size, the month the next tune-up is due, the quick checks, "Your home? Ask", and "Sign in". It has no serial number, no home name and no history.
8. **The old address.** Open `https://tap-demo.peter-hyung-cho.workers.dev/`. Expected: it loads.
9. **A timed visit, which Phase 3a left for now.** On the computer press "Tap". Start a stopwatch, scan with the iPhone, dictate a short note, press "Make log card", then "Confirm". Stop the stopwatch. Record the seconds and whether dictation worked.

An Android check with the same steps is welcome if the borrowed phone is at hand. It is required in plan 2.

**Changed on 2026-12-06.** The first attempt at this check, on 2026-12-05, stopped at step 1: the phone was signed in with an address that is not the tech's, and the blank tag gave no hint. The founder asked for a way to run the demo without swapping addresses, which became the [demo sign-in plan](2026-12-06-demo-sign-in.md). This check was then run on 2026-12-06 on the version with demo sign-in, `456f17ba-6fee-4297-9e63-526b33b5b7ac`. Its parts 1 to 8 were done, though not every result was reported back. Part 9, the timed visit, was not: it moves to the rehearsal in plan 2, after the visit log becomes one screen. Step 12 recorded only the pages a stranger can open, because the recording started after the founder had finished. The rest is taken at the same rehearsal. What was and was not seen is in `docs/measurements.md`.

- [x] **Step 11: Read the log time from the database**

```bash
npx wrangler d1 execute DB --env demo --remote --command "SELECT (created_at - tap_started_at) / 1000.0 AS seconds FROM logs WHERE type = 'visit' AND tap_started_at IS NOT NULL ORDER BY created_at DESC LIMIT 3"
```

Expected: the newest row is the visit from step 10.9.

- [x] **Step 12: Measure processor time**

```bash
npx wrangler tail --env demo --format json
```

While it runs, repeat steps 10.2 to 10.7 once from the computer with a new blank tag, then open the owner's system page, `/home` and `/provider` three more times each. Record `cpuTime` for each route in the table below. Stop the tail with Ctrl+C.

- [x] **Step 13: Record the results**

Add this section to the end of `docs/measurements.md`, filling every value from steps 10 to 12:

```markdown
## The homeowner side on the deployed demo

- Date measured:
- Deployed version:
- Plan: Workers Paid, chosen in the Air Concepts demo spec (decision 8). This settles the decision left pending above.

### Phones

| Check | Result |
|---|---|
| iOS version | |
| Sign-in code from hello@mail.trybrownie.com: inbox or spam | |
| Offered to fill in the emailed code | |
| Setup with the homeowner's email ended on the handoff page | |
| Invite email: inbox or spam, and the logo or name | |
| Claimed after signing in, with two presses | |
| Owner's page: logo or name, Call, Request service, history | |
| Service request reached the office, and Reply went to the homeowner | |
| Office page: the warranty registration and the claimed home | |
| Public card showed nothing private | |
| The old workers.dev address still loads | |
| Dictation into the note box | |
| Scan to Confirm for a visit, by stopwatch, in seconds | |
| Tap to Confirm, from the database, in seconds | |
| Android, if checked | |

### Processor time

| Route | Samples, in ms | Median | Highest |
|---|---|---|---|
| `GET /s/:thingId`, as the owner | | | |
| `GET /s/:thingId`, the public card | | | |
| `GET /home` | | | |
| `GET /provider` | | | |
| `POST /setup/:uid`, with the invite email | | | |
| `GET /handoff/:token` | | | |
| `POST /claim/:token` | | | |
| `POST /s/:thingId/request` | | | |
```

- [x] **Step 14: Update the README**

In `README.md`, replace:

```markdown old=README.md
# Home systems demo
```

with:

```markdown new=README.md
# Brownie
```

Replace:

```markdown old=README.md
- Address: https://tap-demo.peter-hyung-cho.workers.dev
```

with:

```markdown new=README.md
- Address: https://demo.trybrownie.com. The older address, https://tap-demo.peter-hyung-cho.workers.dev, still works.
- Signed in, the front page opens the office page for a provider's member, and "Your systems" for anyone else.
```

and replace:

```markdown old=README.md
- Sign-in codes are emailed through Resend from its test sender, which delivers only to the address the Resend account was made with. Phase 3 adds a domain so anyone can receive them.
```

with:

```markdown new=README.md
- Sign-in codes, invites and service requests are emailed through Resend from `hello@mail.trybrownie.com`, so they reach any address.
- A provider's logo is a file in `public/brand/`, named in the provider's `logo` column.
```

- [x] **Step 15: Record the homeowner side in the roadmap**

In `docs/superpowers/plans/2026-11-26-stage-0-roadmap.md`, add this section directly below the "Phase 3a status" section, with the date filled in:

```markdown
## Phase 3b status

Done on YYYY-MM-DD and merged into `main`, as plan 1 of the Air Concepts demo. The demo runs at https://demo.trybrownie.com and sends email from mail.trybrownie.com. On it a tech handed a new install to a homeowner by email, the homeowner claimed the home and asked for service, the office saw its due list, and a stranger saw only the public card. Results are in [docs/measurements.md](../../measurements.md).

Moved on, not done here: stopping a stranger from blocking someone's sign-in goes to pilot readiness. The demo data script, the phone checklist, look and feel, demo stickers, weak signal and the label reader are plan 2 of the demo.

```

Then add any new note the phone check raised, under a heading "Notes carried into the demo's plan 2".

- [x] **Step 16: Commit**

```bash
git add README.md docs/measurements.md docs/superpowers/plans/2026-11-26-stage-0-roadmap.md
git commit -m "Record the homeowner side on the demo: phone check and measurements"
```

---

## Finishing plan 1

When every task is done:

1. Run `npm test` and `npm run typecheck` one last time. Both must pass.
2. Use superpowers:finishing-a-development-branch to merge `homeowner-side` into `main`, explaining the merge to the founder in plain words, with their yes. The founder's two uncommitted files in the main folder are left as they are. Then remove the worktrees `homeowner-side` and `phase-3a-tech-side`.
3. Pushing to GitHub needs the founder's yes at the time.
4. Tell the founder what they can now do on the demo, and report the phone results, the measurements, and every hardening fix made from a review.
5. The next step is plan 2 of the demo. It starts with mockups of the three beats for the founder to approve, and ends with the night-before checklist. Before it starts, the founder needs in hand: the NFC stickers, Air Concepts' logo and phone number, photos of four units and their data plates, a Claude API account with a few dollars of credit, and a borrowed Android phone.

## Spec coverage

| Spec section | Covered by |
|---|---|
| Demo spec 4, step 1: finish Phase 3a | Task 1. Its timed check and measurements are taken in Task 7 (decision 1) |
| Demo spec 5: logo on the public card, the homeowner's pages and the invite email | Tasks 2, 3 and 4 |
| Demo spec 5: Call on the owner's card beside Request service, full width and 48 pixels tall | Tasks 2, 3 and 5 |
| Demo spec 5: the homeowner's email on setup sends the invite, and the handoff page still shows the code | Task 4 |
| Demo spec 5: a tap lands the owner on the system. Brownie appears once, small, at the bottom | Tasks 2, 3 and 6 (scene test) |
| Demo spec 8: every page marked not to be listed by search engines | Task 2 |
| Demo spec 10: demo.trybrownie.com, email from mail.trybrownie.com, the old address kept | Task 7 |
| Demo spec 12: database changes only add | Task 2 |
| Demo spec 14: the paid Cloudflare plan | Task 7 |
| Stage 0 spec 6: the `invites` table, service request cards, an unclaimed place is looked after by its creator | Tasks 2, 4 and 5 |
| Stage 0 spec 7: the public card and its fixed list of public fields | Task 2 |
| Stage 0 spec 7: a provider sees service requests sent to it. The owner can request service | Task 5 |
| Stage 0 spec 8.2 step 8: the handoff page, "Email it instead", "Skip", the gift wording | Task 4 |
| Stage 0 spec 8.4: claim, the homeowner's page, the owner's system page, the invite rules | Tasks 3 and 4 |
| Stage 0 spec 8.5: request service, the email's contents, reply-to, "Sent to", 3 a day | Task 5 |
| Stage 0 spec 8.7 step 1: the due list | Task 6 |
| Stage 0 spec 9: routes `/claim/:token`, `/home`, `/provider`, `/places/:id/invite`, `/s/:thingId/request` | Tasks 3 to 6. `GET /s/:thingId/request` and `/handoff/:token` are added (decisions 2 and 8) |
| Stage 0 spec 11: 3 service requests per system per day, counted in the database | Task 5 |
| Stage 0 spec 12: an email that cannot be sent says so and offers another try | Tasks 4 and 5 |
| Stage 0 spec 13: tests for invites, the service request email, the public card, and scenes 3 to 5 | Tasks 2, 4, 5 and 6 |
| Stage 0 spec 15: backward compatibility | Tasks 2 and 7 |

Not in this plan, by design. All of it is plan 2 of the demo: look and feel with mockups first, the one-screen visit log, demo data and the reset command, the sticker link and printed QR labels, weak-signal handling and caching, the label reader, the Android rehearsal and the night-before checklist. Reminders and the stop link stay set aside. Closing the sign-in blocking gap moves to pilot readiness (decision 15).
