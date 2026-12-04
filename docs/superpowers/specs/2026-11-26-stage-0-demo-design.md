# Stage 0 demo: design spec

- Date: 2026-11-26
- Status: Draft, awaiting founder review
- Sources: [docs/brief.md](../../brief.md) and the design conversation of 2026-11-26
- Changes: provider value changes 1 to 6, approved by the founder on 2026-11-26. See [the proposal](2026-11-26-stage-0-provider-value-changes.md)
- Changes: on 2026-11-28 the founder approved a public card in place of the minimal card (section 7) and set tune-up reminders aside (section 8.7). See the [install handoff MVP spec](2026-11-28-install-handoff-mvp-design.md)
- Product name: Brownie, chosen by the founder on 2026-11-27, with the domain brownietag.com. This document still writes `[app]` wherever the name appears.

## 1. Purpose

Stage 0 is a working demo, built with simulated tags and no hardware, that the founder uses to recruit two or three pilot service providers.

It has to answer the two questions a provider owner will ask first:

1. How long does it take my tech to tag a system and to log a visit?
2. What does my customer see, and what do I get out of it?

It is also the first test of the riskiest assumption in the business: that a tech will log a visit when it takes under 30 seconds.

## 2. Scope

### 2.1 In scope: five scenes

1. **Tag setup.** A tech taps a blank tag, photographs the equipment label and the unit, picks the home, marks whether it is a new install, confirms, and hands the record to the homeowner with a one-time QR code.
2. **Visit log.** A tech taps a tag, dictates or types a note, optionally adds a photo, and confirms a log card.
3. **Homeowner record.** A homeowner claims their home from the handoff QR or an emailed link, and sees every system and its history, when each is next due, its warranty registration, and quick checks for when something stops working.
4. **Request service.** A homeowner presses "Request service" on a system and the provider that holds the button gets an email with what the tech needs to prepare.
5. **Due list.** The provider sees which systems are due in the next 60 days and which warranty registrations are due. Sending a tune-up reminder from this list was set aside on 2026-11-28 (section 8.7).

### 2.2 Out of scope for Stage 0

Each of these is planned for a later spec. None is built now.

- A second provider logging on an existing tag, and anonymized history
- Swapping the provider that holds the service button
- Provider self-signup (the demo provider and tech are loaded by a script)
- Tune-up reminders, sent by hand or on a schedule (the by-hand design is kept in section 8.7), reminder intervals set by the provider, rules and packs
- Registering warranties with manufacturers
- Looking up the manual and maintenance schedule from a label photo
- Homeowner questions answered by AI, and any multi-turn conversation
- The stranger card's "report a problem" and message relay
- Export, home transfer when a house is sold, re-linking a replacement tag
- Billing and the retention add-on
- The offline log queue, web push, SMS
- Real tags, the encoder tool, the managed key service and the permanent tag domain

### 2.3 Where this sits in the whole product

The brief describes six subsystems. This spec takes a thin slice of the first four.

| # | Subsystem | In Stage 0 |
|---|---|---|
| 1 | Tag identity: link format, keys, verification, simulated tags | Yes, in full except real chips |
| 2 | Record core: things, places, logs, people, grants | Yes, the parts the five scenes need |
| 3 | Chat layer: message in, card out, confirm before save | One-shot only |
| 4 | Provider and homeowner loop | Setup, logging, claim, request service, warranty registration, the provider's due list, the public card |
| 5 | Billing and retention add-on | No |
| 6 | Resilience: offline, re-linking, transfer, export, notifications | No |

Suggested order for the specs that follow: (a) second provider, anonymized history, provider signup and button swap, which the pilot needs; (b) Stage 1 hardware: encoder tool, chip configuration, managed key service, tag domain; (c) automatic reminders and rules; (d) resilience; (e) billing and retention.

## 3. Where this spec differs from the brief

The brief asked for challenges to be stated before a decision is worked around. These were raised with the founder and agreed on 2026-11-26.

| The brief says | This spec does | Reason |
|---|---|---|
| v1 is a web app people install to their home screen | The page in the phone's browser is the main surface. Installing is optional | On iPhone a tag tap always opens the browser, never an installed web app, and the two do not share sign-in. See Appendix B |
| The QR code is a read-only fallback | A provider that already has a relationship with a system may log by QR, marked "not verified on site" | NFC reads fail in the field. View-only QR would lose logs and work against the 80% logging target |
| Secure tags are required for verified visit logs | Kept, with the limits of "verified" stated in section 5.9 | A tap proves less than "the phone is at the tag right now" |
| Chat-first interface | Screens are chat-shaped but each flow is one message in, one card out, one confirm | Every AI round trip costs seconds against the 30-second target, and multi-turn flows fail unpredictably in a live demo |
| Version rules and kinds from day one | Kinds are versioned now. Rules and packs have no tables until a feature needs them | No Stage 0 scene uses rules or packs. Adding tables later is backward compatible |
| A label photo fills in model, manual and maintenance schedule | It fills in kind, make, model and serial | Manual and schedule lookup is a separate problem and no scene needs it |
| Every tag key is derived from one master key | Kept. The derivation is HMAC-SHA256, not NXP's AN10922 | AN10922 cannot be computed inside inexpensive managed key services. HMAC-SHA256 can. See section 5.5 |
| A stranger sees a minimal card with sign in, report a problem and a message relay | A public card with sign in and a tap-to-call link to the provider (section 7). No report a problem and no relay. Changed on 2026-11-28 | A tag must be worth more than a paper sticker in a home nobody has claimed, and to people in the household other than the one who claimed. Report a problem and the relay are not needed for the demo |

## 4. Architecture

### 4.1 Shape

One program, written in TypeScript, running on Cloudflare Workers.

```
Phone browser  --HTTPS-->  Worker (one program)
                             |-- D1   SQLite database: all records
                             |-- R2   file storage: photos
                             |-- Claude API: label reading, note to card
                             |-- Resend: sign-in codes, invites, service requests
```

- **Workers** runs the program on Cloudflare's network on demand. There is no machine to keep running, nothing sleeps, and there is no cold start.
- **D1** is Cloudflare's hosted SQLite.
- **R2** is Cloudflare's file storage.
- Pages are HTML built on the server. There is no front-end framework. One small script handles the camera picker and shrinks photos before upload.

### 4.2 Why this approach

Chosen over a single Python server and over Supabase:

- Tag links must keep working forever. This option has no machine of ours to fail and nothing that pauses when idle.
- It starts at $0 a month.
- The database is SQLite, which the founder knows, and it exports as plain SQL.
- The founder's role is to review and steer, so hosting robustness outweighs the language being TypeScript.

Accepted costs: TypeScript is the founder's weaker language; the free tier allows 10 ms of processor time per request, which has to be measured early (section 17); and there is moderate lock-in, limited by using standard SQL and a web framework that also runs elsewhere.

### 4.3 Libraries

Kept to four:

| Library | Use |
|---|---|
| Hono | Small web framework for routes and server-rendered pages. Runs on Workers and elsewhere |
| @anthropic-ai/sdk | The official Claude client |
| Zod | Schemas for AI output and for kind definitions |
| A small QR code generator (chosen in the plan) | The handoff QR and the simulator QR, drawn as SVG on the server |

Email is sent with a plain HTTPS request to Resend, with no library.

### 4.4 Pieces

Each piece has one job and can be tested alone.

| Piece | Job | Depends on |
|---|---|---|
| Tags | Parse links, derive keys, verify taps, issue tap passes, run the simulator | Database for the registry. The math itself is pure functions |
| Access | One function that decides what a person may see and do | Records, sign-in state, tap pass |
| Records | Homes, systems, kinds, logs, grants, photos | Database, file storage |
| Sign-in | Email codes, sessions, homeowner invites | Database, email |
| AI | The two Claude calls and their schemas | Claude API |
| Pages | Routes and server-rendered HTML | All of the above |

### 4.5 Environments

| Environment | Where | Simulator | Keys | Email |
|---|---|---|---|---|
| local | The founder's laptop, with local copies of the database and file storage | On | Test master | Codes are printed to the console, not sent |
| demo | Deployed on Cloudflare's free `workers.dev` address, with its own database | On | Test master | Sent for real |
| production | Created in a later stage | Off | Its own master | Sent for real |

One setting, `ENV`, takes the value `local`, `demo` or `production`. The simulator and key version 0 work only when `ENV` is exactly `local` or `demo`. Any other value, including a missing or mistyped one, is treated as production.

Settings:

| Name | Kind | Purpose |
|---|---|---|
| `ENV` | Variable | Which environment this is |
| `TAG_LINK_BASE` | Variable | The address tag links start with |
| `AI_MODEL` | Variable | Which Claude model to call |
| `AI_DAILY_CAP` | Variable | Most AI calls allowed per day across the app |
| `TAP_PASS_MINUTES` | Variable | How long a tap pass lasts. Default 30 |
| `TAG_MASTER_V0` | Secret | The test master key |
| `ANTHROPIC_API_KEY` | Secret | Claude API access |
| `RESEND_API_KEY` | Secret | Email sending |
| `ADMIN_TOKEN` | Secret | Guards the simulator |

Secrets are never committed. Locally they live in a `.dev.vars` file that git ignores.

## 5. Tag links, tap verification and keys

This section defines things that become permanent. They are frozen when the first real chip is encoded in Stage 1, not before. Until then, Stage 1 findings may still change them.

### 5.1 Link format, version 1

```
NFC:  https://{tag-host}/1/{UID}?c={CTR}&m={MAC}
QR:   https://{tag-host}/1/{UID}
```

| Part | Meaning | Form |
|---|---|---|
| `1` | Link format version | Decimal |
| `UID` | The chip's 7-byte ID, mirrored in plain form | 14 hex characters |
| `CTR` | The chip's read counter | 6 hex characters, most significant byte first. `00002A` is 42 |
| `MAC` | The chip's truncated signature | 16 hex characters |

Rules:

- The chip emits uppercase hex. The server accepts either case and normalizes to uppercase.
- Lengths are exact. Anything else is treated as a QR-level visit to that tag if the UID is well formed, and as "not active" otherwise.
- Unknown query parameters are ignored.
- The link carries nothing about the equipment. The tag registry maps a tag to a system, so a replacement tag can be linked to the same system later.
- The link carries the format version only. Which key scheme a tag uses is recorded per tag in the registry.

### 5.2 What a real chip will be configured to do

Recorded now because the link depends on it. Exact byte-level settings belong to the Stage 1 spec and must be confirmed against the NXP datasheet there.

- NTAG 424 DNA, Secure Dynamic Messaging enabled on the NDEF file
- Plain UID mirror and plain read-counter mirror, ASCII encoding
- A signature computed with the key in slot 1, over an empty input
- Random ID off, no counter limit
- Reading is free. Writing and changing settings need the key in slot 0
- All five key slots changed from the factory default

### 5.3 Verifying a tap

Inputs are the UID, counter and MAC from the link. A QR link has no counter or MAC, so it skips steps 2 to 8 and is never fresh.

1. Look the UID up in the registry. If it is unknown or retired, stop: show the "not active" card.
2. Derive the tag's slot 1 key (section 5.5).
3. Build `SV2`, 16 bytes: `3C C3 00 01 00 80`, then the 7 UID bytes, then the 3 counter bytes **least significant byte first** (the reverse of their order in the link).
4. Session key = AES-CMAC(slot 1 key, `SV2`).
5. Full signature = AES-CMAC(session key, empty message), 16 bytes.
6. Expected MAC = the bytes at positions 1, 3, 5, 7, 9, 11, 13 and 15 of the full signature, counting from 0.
7. Compare the expected MAC with the link's MAC in constant time.
8. If they match, require the counter to be greater than the last accepted counter for that tag, and store the new value in the same database statement:
   `UPDATE tags SET last_counter = :ctr WHERE uid = :uid AND last_counter < :ctr`
   The tap is fresh only if exactly one row changed. This makes two simultaneous requests with the same link safe.

A higher counter is accepted even if it skips values, because a phone may read a tag more than once per tap.

AES-CMAC follows RFC 4493 and is implemented in the Tags piece on top of the platform's built-in AES. It is checked against the vectors in Appendix A.

### 5.4 Outcomes of a tap or scan

`GET /1/{UID}` never shows an error page for a bad or missing signature.

| Link | Tag in registry | Result |
|---|---|---|
| Signature valid and counter fresh | Active | Tap pass issued. Redirect to the system page |
| Signature valid and counter fresh | Blank | Tap pass issued. Redirect to the setup page |
| Signature wrong, counter stale, or a QR scan | Active | No tap pass. Redirect to the system page with QR-level access |
| Signature wrong, counter stale, or a QR scan | Blank | No tap pass. The setup page explains that setup needs a tap |
| Anything | Unknown or retired | A neutral card: "This tag is not active." |

The server does not reveal which check failed. Failures are written to the server log for later review.

### 5.5 Key derivation, version 1

Every chip has five key slots, numbered 0 to 4. Each slot gets its own key:

```
message  = "tagkey" (6 ASCII bytes) || 0x00 || key_version (1 byte) || UID (7 bytes) || slot (1 byte)
tag_key  = first 16 bytes of HMAC-SHA256(key = master, message)
```

- The message is always 16 bytes.
- The master is 32 random bytes.
- Slot 0 is used to configure the chip. Slot 1 signs taps. Slots 2 to 4 are unused but still set, so no factory-default key remains.
- Separate keys per slot mean that learning the signing key does not allow reconfiguring the chip.

HMAC-SHA256 was chosen because AWS and Google key services can compute it with a key that never leaves the service. NXP's AN10922 derivation cannot be computed that way.

### 5.6 Key versions and where masters live

The registry stores a key version for every tag. Each version names one master.

| Version | Used for | Where the master lives |
|---|---|---|
| 0 | Simulated tags in local and demo | A secret in each environment. Allowed only when `ENV` is `local` or `demo` |
| 1 and up | Real tags, from a later stage | Created inside a managed key service and never exported. The server asks the service for each derived key |

The code reaches keys through one function, `deriveTagKey(keyVersion, uid, slot)`, which returns its result asynchronously so that a network call to a key service can replace the local computation later without touching callers.

### 5.7 Tap passes

A fresh, valid tap produces a tap pass.

- The pass is a random 32-byte token. The server stores only its SHA-256 hash, with the tag UID, the counter, and creation and expiry times.
- The token is set as a cookie named `tap`: HttpOnly, Secure, SameSite=Lax, 30 minutes. The duration is a setting.
- After issuing the pass the server redirects to a clean address. Reloading therefore does not resubmit the original link, which would otherwise look like a replay.
- The pass survives sign-in, so a tech who has to sign in after tapping does not need to tap again.
- An action is "verified on site" when the request carries a pass that has not expired and belongs to the tag linked to that system.

Stage 0 serves tag links and the app from the same address. If a later stage puts tag links on a separate domain, the redirect will have to carry a one-time token that the app address exchanges for the cookie. That is a Stage 1 decision.

### 5.8 Simulated tags

A simulated tag stands in for a chip.

- It is a registry row with source `simulated` and key version 0, plus a row in `sim_tags` holding the chip's own counter.
- The chip's counter and the server's `last_counter` are stored separately on purpose. One is what the chip has counted, the other is what the server has accepted.
- The simulator page, `/sim`, exists only when `ENV` is `local` or `demo`, and needs the admin token. It can create a blank simulated tag and "tap" any simulated tag.
- A tap increments the chip counter, derives the slot 1 key, computes the MAC exactly as section 5.3 describes, and shows the resulting link as a button and as an on-screen QR code.
- Scanning that QR with a phone sends the phone through `GET /1/{UID}`, the same route a real tap will use.

The simulator and the verifier share the signing code, so a bug there would pass unnoticed if they were only tested against each other. The verifier is therefore tested against published vectors (Appendix A).

### 5.9 What a verified tap proves

It proves that someone read the tag at some point after the last tap the server accepted. It does not prove the phone is at the tag at this moment.

Anyone can read a tag several times, keep the links without opening them, and open one later from somewhere else. A kept link stays valid until the server accepts a higher counter from that tag.

Consequences for the design:

- Trust always comes from the signed-in account together with the tap, never from the tap alone.
- "Verified on site" is shown as a marker on a log entry. It is not used to grant access to anything valuable by itself.
- NXP's guidance is the same: tracking the counter is the minimum a verifier should do, and stronger proof needs an app that authenticates with the chip.

### 5.10 Provisioning real tags (interface only)

Not built in Stage 0. Recorded so the design stays consistent.

The Stage 1 encoder tool, and later a factory, will not hold a master and will not derive keys. They send a tag's UID to the server over an authenticated connection. The server registers the tag and returns its five keys and the link template. Key derivation and tap verification therefore exist in one place only.

## 6. Data model

SQLite tables. Record IDs are random UUIDs. Times are whole milliseconds since 1970. Secret tokens are stored as SHA-256 hashes.

| Table | Columns | Notes |
|---|---|---|
| `people` | id, email (unique), name, phone, created_at | Anyone with an account |
| `providers` | id, name, contact_email, phone, created_at | A service company |
| `provider_members` | provider_id, person_id, role, created_at | role is `owner` or `tech` |
| `places` | id, label, owner_person_id (nullable), created_by_provider_id, created_at, claimed_at | A home. No owner until claimed. `reminders_off_at` arrives with reminders (section 8.7) |
| `kinds` | id, slug, version, name, definition (JSON), created_at | Unique on slug and version |
| `things` | id, place_id, kind_id, name, details (JSON), unit_photo_id, label_photo_id, service_provider_id, created_by_provider_id, created_at | One system |
| `tags` | uid, key_version, source, status, last_counter, thing_id (nullable), created_at | source is `simulated`, `hand` or `factory`. status is `blank`, `active` or `retired`. last_counter starts at 0 |
| `sim_tags` | uid, counter | The simulated chip's own counter |
| `tap_passes` | token_hash, tag_uid, counter, created_at, expires_at | Section 5.7 |
| `logs` | id, thing_id, type, author_person_id, author_provider_id (nullable), raw_note, card (JSON), photo_ids (JSON), verified_on_site, tap_started_at (nullable), corrects_log_id (nullable), created_at | Append-only |
| `grants` | id, thing_id, provider_id, scope, granted_by, created_at, revoked_at (nullable) | A provider's relationship with a system |
| `photos` | id, uploaded_by_person_id, bytes, created_at | The file itself is in R2 under the same id |
| `invites` | token_hash, place_id, created_by_person_id, sent_to_email (nullable), created_at, expires_at, claimed_by_person_id (nullable), claimed_at (nullable) | One-time homeowner claim links |
| `login_codes` | id, email, code_hash, created_at, expires_at, attempts, used_at (nullable) | Sign-in codes |
| `sessions` | token_hash, person_id, created_at, last_seen_at, expires_at | Signed-in browsers |
| `ai_usage` | day, calls | Daily cap counter |

Details:

- **Logs are append-only in the database.** Two triggers reject any `UPDATE` or `DELETE` on `logs`. No code path can change history. A correction is a new row with type `correction` and `corrects_log_id` set. Stage 0 has no correction screen; the column exists so the model is right from the start.
- **Log types** in Stage 0: `setup`, `visit`, `service_request`, `warranty_registered`. `reminder_sent` arrives with reminders (section 8.7).
- **Log cards** by type:
  - `setup`: a marker that the tag was placed, and `new_install`, true or false
  - `visit`: summary, work done, parts, follow-up
  - `service_request`: the homeowner's message and the contact details they chose to share
  - `warranty_registered`: a marker. The author is whoever pressed "Mark registered"
  - `reminder_sent`, not in Stage 0 since 2026-11-28: the due date the reminder was for, and the SHA-256 hash of its stop token (section 8.7)
- **Kinds** seeded at version 1: furnace, air conditioner, heat pump, water heater, boiler, other. A definition lists the fields shown for that kind. All six use the same four fields in version 1: manufacturer, model, serial, year made. A thing points at one specific kind row, so a later version 2 never changes existing things.
- **Kinds version 2** is seeded beside version 1, and setup uses the newest version of each kind. It adds:
  - A "Filter size" field for furnace, air conditioner and heat pump.
  - `service_every_months` in the definition: 12 for furnace, air conditioner, heat pump, water heater and boiler, none for "other". These are starting values, to be checked with a pilot provider.
  - `quick_checks` in the definition: three or four checks a homeowner can do safely, with no tools and no opening of panels, gas or wiring. Furnace, boiler and water heater also carry the fixed line "If you smell gas, leave the home and call your gas company." The wording is written in the Phase 3 plan and reviewed by a pilot provider before the demo. Furnace example: thermostat set to Heat with working batteries, furnace power switch on, breaker not tripped, filter not clogged.
  - Systems set up on version 1 have no interval and no quick checks, and keep version 1.
- **Next due** is worked out, not stored: the time of the latest `visit` entry, or of the `setup` entry if there is no visit, plus the kind's `service_every_months`. A kind without an interval has no due date. Shown as month and year.
- **Warranty registration due** is worked out, not stored: for a system whose `setup` card says `new_install`, the setup time plus 60 days, until a `warranty_registered` entry exists.
- **Grants** have one scope in Stage 0, `service`, meaning the provider may see the system's record and log visits. `granted_by` is `setup` in Stage 0.
- **The service button** is `things.service_provider_id`. It is set at setup to the provider that placed the tag.
- **An unclaimed place** is looked after by the provider that created it. That provider can log visits and send invites. It cannot become the owner.
- **`tap_started_at`** on a log copies the creation time of the tap pass used, so log time can be measured (section 14).

## 7. Access rules

One function, `accessFor(person, thing or blank tag, tap pass)`, is called by every page and every action. It returns what the person may see and do. Nothing else in the code decides access.

| Who | Sees | Can do |
|---|---|---|
| Not signed in, active tag, by tap or QR | The public card, described below the table | Sign in. Call the provider |
| Not signed in, or signed in but not a provider's tech, blank tag | "This tag is not set up yet." | Sign in |
| Signed-in tech, blank tag, valid tap pass for that tag | Setup screen | Set up the tag |
| Signed-in tech, blank tag, no valid pass | A message that setup needs a tap | Nothing |
| Tech whose provider has an active grant, valid tap pass | The system's record and that provider's own entries | Log a visit, marked verified on site. Mark the warranty registered |
| Same tech, no valid pass (QR or stale link) | Same | Log a visit, marked not verified on site. Mark the warranty registered |
| Tech from any other provider, or any other signed-in person | The public card | Call the provider |
| The person who owns the place | Everything, with real provider names | Request service |

Rules behind the table:

- Ownership is checked first, then provider membership.
- A provider's first contact with a system needs a valid tap pass. In Stage 0 the only first contact is setup.
- A provider sees its own entries in full, plus service requests sent to it. It does not see another provider's entries. No other provider exists in Stage 0, but this default is already the safe one for when they do.
- The second-to-last row is deliberate. A second provider logging on an existing tag needs the anonymized view from the next spec. Until that exists, they see what a stranger sees.
- The rules for sending and stopping reminders were set aside with reminders on 2026-11-28 and are kept in section 8.7.
- **The public card** replaced the minimal card on 2026-11-28. It is what anyone sees who is not the owner and not a member of a provider with a grant. It shows:
  - the unit photo
  - "Maintained with [app] by [provider]", and the provider's phone number as a tap-to-call link when the provider has one
  - the kind, the manufacturer and the model, and the filter size for kinds that have it
  - the month the next tune-up is due
  - the kind's quick checks and safety line, under "Not working?"
  - "Your home? Ask [provider] to send you an invite." Final wording to be confirmed by the founder
  - Sign in
- The public card never shows the serial number, the year made, any log entry or note, label or log photos, install and warranty lines, the home's label, or anyone's contact details other than the provider's phone.
- Which details are public is a fixed list in the code: manufacturer, model and filter size. A field added to a kind later stays private until it is added to that list.
- Install and warranty lines are shown to the owner and to providers with a grant only.
- The unit photo is visible to anyone who has the system's link. That is intended: it lets anyone check that a sticker is on the equipment it claims. Label photos and log photos are visible only to the owner and to a provider with a grant.

## 8. Flows

In every flow, nothing becomes a record until the person presses a confirm button. Uploaded photos are held as files until then and are attached at confirmation.

### 8.1 Sign-in

1. The person enters an email address.
2. The server creates a 6-digit code, valid for 10 minutes, and emails it. The page says a code is on its way whether or not the address has an account.
3. The person types the code into the same page. The code field is marked so phones can offer to fill it in.
4. After 5 wrong attempts the code is dead and a new one is needed.
5. On success the server sets a session cookie named `sid`: HttpOnly, Secure, SameSite=Lax, 90 days, renewed on use. A first-time person is asked for their name.
6. The person returns to the page they came from.

Emailed links are not used for sign-in. On iPhone they open in a different browser context from the one that asked.

A tap lands on the system page first, never directly on a sign-in form.

### 8.2 Scene 1: tag setup

Who: a signed-in tech with a valid tap pass for a blank tag.

1. The tech taps a blank tag. The setup page opens.
2. The tech photographs the equipment label. The phone shrinks the photo and uploads it. The server stores it, calls the label reader, and fills an editable card: kind, manufacturer, model, serial, year made. Filter size, for kinds that have it, is typed by the tech and is optional.
3. If the label cannot be read, or AI is unavailable, the card is empty and the tech types the fields. Only the kind is required.
4. The tech photographs the unit itself. This photo is required.
5. The tech picks the home: one of the five homes this tech most recently added a system to, or a new one with an optional label such as a street name.
6. The tech ticks "This is a new install" if the equipment was installed on this visit. It is off by default.
7. The tech confirms. In one database transaction the server creates the place if new, creates the system, links the tag and marks it active, gives the provider a grant and the service button, and writes a `setup` log entry recording whether it is a new install.
8. The handoff page shows a one-time QR code for the homeowner, with "Email it instead" and "Skip". It and the invite email say, with the kind's name filled in: "We put a smart tag on your furnace. Tap it any time to see its history, warranty and when it's due. It's yours, free, even if you ever switch companies." Final wording to be confirmed by the founder.

Setup never waits on the homeowner. The record exists, unclaimed, as soon as step 6 completes.

### 8.3 Scene 2: visit log

Who: a signed-in tech whose provider has a grant on the system.

1. The tech taps the tag. The system page opens with a note box.
2. The tech dictates with the keyboard's microphone or types, and optionally adds a photo.
3. The tech presses "Make log card". The server calls the note-to-card step and shows a card: summary, work done, parts, follow-up. Every field can be edited.
4. The tech presses "Confirm". The server writes a `visit` entry with the card, the raw note, any photo, whether it was verified on site, and the tap start time.
5. If AI is slow, down or over its daily cap, the card shows the raw note as the summary and can still be confirmed.

The raw note is always stored with the entry.

### 8.4 Scene 3: homeowner claims and views

1. The homeowner scans the handoff QR or opens the emailed link. The claim page shows only the kinds of systems at the home and the provider's name.
2. The homeowner presses "This is my home" and signs in with an email code.
3. The server sets them as the owner of the place, records the time, and marks the invite used.
4. Their home page shows one card per system: unit photo, kind, model, last visit, next tune-up due, provider, and "Request service".
5. Opening a card shows the system's details and full history. For a new install it also shows "Installed by [provider] on [date]" and then either "Warranty registered on [date]" or "Warranty registration due by [date]", with the line "Most manufacturers need registration within 60 days for the full warranty." Under "Not working?" it lists the kind's quick checks, above "Request service".
6. Set aside with reminders on 2026-11-28: if reminders are off for the home, the home page says so and offers "Turn reminders back on".

Invite rules:

- An invite is a random 32-byte token in a link. Only its hash is stored.
- It works once and expires after 14 days.
- Creating a new invite for a place cancels any earlier unused one.
- A used link says it has already been used. An expired link says to ask the provider for a new one.
- The provider that created a place can send an invite later from its provider page, as a QR or by email. This is the office backup for when nobody was home.

### 8.5 Scene 4: request service

1. The homeowner presses "Request service" on a system.
2. They add an optional message and confirm which contact details to share: name, email, and optionally phone.
3. The server writes a `service_request` entry and emails the provider that holds the button. The email carries the system's details, its age from the year made, the date and summary of the last visit, the next due date, the home's label, the message, the shared contact details, and a link to the system page, which shows the unit photo. Text and one link only, no attachments. The homeowner is the reply-to address.
4. The card shows "Sent to [provider]" with the date.

A system accepts at most 3 requests a day.

### 8.6 Warranty registration

Who: a member of a provider with a grant on the system.

1. For a system set up as a new install, the system page shows the provider "Warranty registration due by [date]" and a "Mark registered" button.
2. Pressing it, after the provider has registered the unit on the manufacturer's site, writes a `warranty_registered` entry. The due line is replaced by "Warranty registered on [date]".
3. A system has at most one `warranty_registered` entry. Pressing again writes nothing.

Registrations that fall due in the next 60 days also appear in the provider's due list (section 8.7). The wording never says registration is required for every brand, because terms differ and some places, such as California and Quebec, do not allow registration requirements.

### 8.7 Scene 5: the due list

Who: a member of the provider that holds the system's button.

1. The provider page shows "Due in the next 60 days": systems whose next due date is within 60 days or already past, and warranty registrations due in that window.

**Reminders, set aside on 2026-11-28.** Every due date in a 90 day pilot falls about a year out, so sending reminders is not built in Stage 0 or for the pilot (see the [install handoff MVP spec](2026-11-28-install-handoff-mvp-design.md)). Steps 2 to 6 and the rules under them are kept as the design for when reminders are built, before the first real due date.

2. Each system there whose home is claimed, and whose home has reminders on, has a "Send reminder" button. It is shown only if no `reminder_sent` entry exists after the system's latest visit, or its setup if there is no visit.
3. Pressing it sends one email to the owner: subject "Your furnace tune-up is due", a line saying it is due in [month year], a link to the system page with "Request service", and "Stop these reminders". The provider's contact email is the reply-to address.
4. The server writes a `reminder_sent` entry with the due date and the hash of a new random 32-byte stop token.
5. The stop link opens a page with one "Stop reminders" button and no sign-in. Opening the page changes nothing, because email security scanners open links on their own. Pressing the button sets `reminders_off_at` on the home.
6. The owner can turn reminders back on from their home page.

Rules for reminders, moved here from section 7:

- Sending a reminder needs membership of the provider that holds the system's button, a claimed home, and reminders not turned off for that home.
- Anyone holding a reminder's stop link may turn reminders off for that home without signing in. That is the only thing the link allows.
- The owner may turn reminders off or back on.

Sending is manual at first so the provider sees exactly what goes out. Automatic sending belongs to a later spec.

## 9. Pages and routes

| Route | Who | Purpose |
|---|---|---|
| `GET /1/:uid` | Anyone | Tap or QR entry (section 5.4) |
| `GET /s/:thingId` | Anyone | System page, drawn according to access |
| `GET /setup/:uid`, `POST /setup/:uid` | Tech with a pass | Setup screen and confirmation |
| `POST /ai/label` | Tech | Upload a label photo and get fields back |
| `POST /photos` | Signed in | Upload a photo |
| `GET /photo/:id` | By access | Serve a photo |
| `POST /s/:thingId/log/draft` | Tech with a grant | Note to card |
| `POST /s/:thingId/logs` | Tech with a grant | Confirm a visit log |
| `POST /s/:thingId/request` | Owner | Request service |
| `POST /s/:thingId/registered` | Member of a provider with a grant | Mark the warranty registered |
| `POST /s/:thingId/remind` | Member of the provider that holds the button | Send a tune-up reminder. Set aside on 2026-11-28, not built |
| `GET /reminders/stop/:token`, `POST /reminders/stop/:token` | Anyone with the link, no sign-in | Stop reminders for that home. Set aside on 2026-11-28, not built |
| `POST /places/:id/reminders` | Owner | Turn reminders back on. Set aside on 2026-11-28, not built |
| `GET /claim/:token`, `POST /claim/:token` | Anyone, then signed in | Claim a home |
| `GET /home` | Signed in | The homeowner's homes and systems |
| `GET /provider` | Provider member | The provider's homes, with the invite action and the due list |
| `POST /places/:id/invite` | Member of the creating provider | Make an invite: QR or email |
| `GET /signin`, `POST /signin`, `POST /signin/code`, `POST /signout` | Anyone | Sign-in |
| `GET /sim`, `POST /sim/tags`, `POST /sim/tags/:uid/tap` | Admin token, not production | Simulator |

All user-facing text avoids em dashes. Every screen is usable one-handed on a phone.

## 10. AI

### 10.1 Rules

- Two calls only. Each is one request and one answer.
- Each answer must match a fixed schema, enforced by the Claude API's structured output feature and checked again on the server. An answer that does not match is discarded.
- AI output is data shown to a person for confirmation. It is never run as code and never saved without a confirm.
- AI never blocks saving. Every flow has a path that works without it.

### 10.2 Label reader

- Input: the label photo, shrunk on the phone to at most 1600 pixels on its long side, and the list of kinds.
- Output: `kind` (one of the kind slugs), `manufacturer`, `model`, `serial`, `year_made`. Any field it cannot read is empty. It is told to leave a field empty in preference to guessing.
- Time limit: 12 seconds, no retries. After that the card is empty for typing.

### 10.3 Note to card

- Input: the tech's raw note and the system's kind and model.
- Output: `summary` (one or two sentences), `work_done` (list), `parts` (list), `follow_up` (text or empty).
- It is told to use only what the note says and to add nothing.
- Time limit: 8 seconds, no retries. After that the card carries the raw note as the summary.

### 10.4 Model

The model is the founder's decision and is a setting, `AI_MODEL`.

- Default: Claude Opus 5.5 (`claude-opus-5-5`) at low effort.
- Alternative: Claude Haiku 5.5 (`claude-haiku-5-5`), which is cheaper and faster.
- Rough estimates, to be replaced by measurements: on Opus 5.5 about 2 to 3 cents per label read and about 1 cent per note; on Haiku 5.5 well under a tenth of a cent each.
- The plan includes a step that runs both models on real label photos and reports accuracy and seconds against the 30-second budget.

A refusal from the API is treated like a timeout: the flow falls back to manual entry. The server-side refusal fallback that the SDK guidance recommends for this model is turned on.

### 10.5 Limits and safety

- A daily cap, `AI_DAILY_CAP`, across the whole app. Past the cap, flows use their manual path.
- A label or a note may contain text that tries to instruct the model. The effect is limited to a wrong field value, which a person sees and confirms or corrects.
- What goes to Anthropic: label photos and note text. Unit photos, homeowner contact details and email addresses do not. The privacy notice must say this.

## 11. Security, abuse and privacy

- **Cookies.** `sid` and `tap` are HttpOnly, Secure and SameSite=Lax, and are set by the server, not by script.
- **Cross-site requests.** Every request that changes something must come from the app's own address, checked from the Origin header.
- **Headers.** A content security policy that allows only the app's own scripts and styles, HSTS, no content-type sniffing, and no referrer sent from tap pages so link parameters do not leak.
- **Rate limits by address**, using Cloudflare's built-in limiter. It counts per Cloudflare location and is approximate, which is acceptable for these:

  | Route | Limit per minute |
  |---|---|
  | Tap entry | 30 per address |
  | Sign-in code request | 5 per address |
  | Photo upload | 20 per session |
  | AI calls | 10 per session |

- **Exact limits in the database**, where approximate is not good enough: 5 attempts per sign-in code, 3 codes per email per 15 minutes, 3 service requests per system per day, and the daily AI cap. One reminder per system per due cycle arrives with reminders.
- **Photos.** Only JPEG is accepted, at most 2 MB after shrinking, and the server checks the file's first bytes. Shrinking on the phone redraws the image, which removes embedded data including GPS location. Photos are served only through the server after an access check.
- **The public card** shows nothing private (section 7). A tap and a QR scan show the same card, and a QR link never changes, so everything on the card must be safe to show to anyone who has ever photographed the label.
- **Simulator.** Needs the admin token and does not exist in production.
- **No passwords and no payments exist in Stage 0.** Nothing a tap leads to asks for either.
- **Privacy.** No analytics or tracking scripts. Data leaves the app only to Anthropic (section 10.5) and to Resend, which sees the emails it sends.

## 12. Error handling

- Every message says what happened and what to do next, in plain words, with no codes and no em dashes.
- A bad or stale tap degrades to QR-level access. It is never an error page.
- AI failure degrades to manual entry.
- If an email cannot be sent, the page says so and offers to try again. A sign-in code or invite is never shown on screen as a substitute.
- A failed photo upload keeps the rest of the form and offers a retry.
- Setup is one database transaction. It completes fully or not at all, so a tag is never left half linked.
- Unexpected errors show a short apology and a way back, and write the detail to the server log.

## 13. Testing

Tests run with Vitest and Cloudflare's Vitest plugin, inside the same runtime as the deployed program, against a local database that is reset for each test file.

| Area | What is checked |
|---|---|
| AES-CMAC | RFC 4493 vectors (Appendix A.1) |
| Tap verification | NXP AN12196 vectors and the community plain-mode vector (A.2), with the key supplied directly |
| Key derivation | Our own frozen vectors (A.3). Once real tags exist these values may never change, so a failing test here means shipped tags would break |
| Replay | A link accepted once is rejected the second time. A lower counter is rejected. A skipped-ahead counter is accepted. Two simultaneous requests with one link produce one pass |
| Link parsing | Case, wrong lengths, missing parts, extra parameters |
| Access | One test per row of the table in section 7 |
| Append-only logs | An `UPDATE` and a `DELETE` on `logs` are both rejected |
| The five scenes | Each runs end to end through the real routes with simulated taps, AI replaced by fixed answers, and email captured |
| AI fallback | Timeout, refusal, a non-matching answer, and the daily cap each lead to the manual path |
| Sign-in | Wrong code, expired code, too many attempts, reused code |
| Invites | Used twice, expired, replaced by a newer invite |
| Next due | Counted from setup, then from the latest visit. A kind without an interval and a version 1 system show none |
| Reminders (set aside on 2026-11-28, not built) | Sent only for a claimed home with reminders on, only by the provider holding the button, once per cycle. A new visit starts a new cycle |
| Stop link (set aside on 2026-11-28, not built) | Opening the page changes nothing. Pressing the button stops reminders without sign-in. An unknown token shows a neutral page. The owner can turn reminders back on |
| Warranty | Not a new install shows nothing. A new install shows the due date. Marking it shows the registered date. A second mark writes nothing |
| Service request email | Carries age, last visit, next due and the system link |
| Public card | Shows the provider's phone as a call link, the kind, manufacturer, model, filter size, next due month and quick checks. A provider without a phone shows no call link. Never shows the serial number, year made, a log entry, a note, a label or log photo, or the install and warranty lines |
| Kinds version 2 | A system on version 1 keeps version 1 after version 2 is added |

Not run on every change:

- **AI accuracy.** A small set of real label photos from the founder's own equipment, with the expected fields written down. Run on demand because it costs money. It also serves as the model comparison in section 10.4.
- **Phones.** A short manual checklist on an iPhone and an Android phone: scan the simulator QR, receive and enter a code, take photos, dictate a note, and time the log flow.

## 14. Measurements

The brief's first pilot measure is median tech log time under 30 seconds.

Every `visit` entry stores `tap_started_at`, the time its tap pass was issued, and `created_at`, the time it was confirmed. The difference is the log time. Entries logged by QR have no tap start time and are left out of the median.

No extra tracking is needed. A database query gives the median.

## 15. Backward compatibility

- **Stage 0 creates no permanent commitments.** The demo database is disposable and may be wiped at any time. No real tag exists.
- **Frozen at the first real chip (Stage 1):** link format version 1 (section 5.1), key derivation version 1 for each key version in use (section 5.5), and the signature check (section 5.3), which the chip defines.
- **How later change arrives:** a new link format version or a new key version, alongside the old one. The registry's per-tag key version and the version in the link exist for exactly this.
- **From the pilot onward,** any database change must keep existing records readable, and any change that could break a shipped tag link or lose history must be called out before it is made.

## 16. Costs

| Item | Stage 0 cost | Notes |
|---|---|---|
| Cloudflare Workers, D1, R2 | $0 a month | $5 a month if the free processor limit proves too tight |
| Resend email | $0 a month | Free tier of 3,000 emails a month, 100 a day |
| Claude API | A few dollars in total | Prepaid credit. Cents per demo |
| A domain | About $11.20 a year | brownietag.com, needed in Phase 3b so anyone can receive email. Cloudflare Registrar sells .com at cost, and Verisign raised the .com price on 2026-11-01. Resend's free plan allows 3 domains, 100 emails a day and 3,000 a month |
| Hardware | $0 | None in Stage 0 |

Prices were read from the providers' pages in the week of 2026-11-23 and must be re-checked before anything is paid for.

## 17. Risks and open items

### To measure early in the build

- **Free-tier processor limit.** 10 ms per request. Tap verification and page rendering should fit; waiting on the database, AI or email does not count. Measure on the deployed demo in the first steps. The fallback is the $5 plan.

### Not verified, to resolve before the stage that depends on them

- **Factory key hand-over.** No tag vendor publicly documents accepting customer-derived per-tag keys. The exchange "vendor sends UIDs, we return keys" is technically simple but unconfirmed. Ask when requesting the vendor quote.
- **The USB encoder on macOS 26.** The vendor lists driver support only up to macOS 15. Others report the reader working with this chip, though not on this version.
- **Tag hardware and price.** The only priced on-metal secure tag found was about EUR 1 each, rated for rain and spray only, with no printed QR. The brief's tag price list cannot be checked until an outdoor-rated quote exists.
- **Email sender.** Resend is believed to require a verified domain before it will send to addresses other than the account owner's. Confirm when email is first wired up.
- **iPhone default browser.** Apple documents that a tag opens in Safari. One user report says a different default browser was offered. Sign-in is per browser, so a person whose taps open somewhere unexpected would need to sign in there.
- **Android installed web apps.** Whether a tap opens inside an installed web app or a browser tab is unverified. Sign-in is shared with Chrome either way.

### Product risks the founder should weigh

- **The demo has no physical tap.** Scanning a QR on a screen shows the software but not the feel of tapping a sticker on a furnace. Before in-person provider meetings, consider bringing Stage 1 forward, or trying a few real tags with a free phone app that claims to program them. Both are unverified for our key scheme.
- **The competitor objection.** A provider will ask what stops a competitor benefiting from tags they paid for. Nothing does, because the homeowner owns the record. The answer for the pitch: the provider that placed the tag holds the service button until the homeowner chooses otherwise, and reminders and service requests go to that provider. A paper sticker gets covered by the next company's sticker; this relationship does not. The record also protects the provider by showing what they did and did not do.
- **The six-month kill criterion is statistically weak at pilot size.** With 40 to 100 tagged systems, few homes will change provider in six months. "No second provider logged" could reflect small numbers, not a failed loop. Consider arranging the test: ask a second friendly provider to service some pilot homes.
- **Sign-in friction for techs.** The first sign-in needs an email code. Sessions last 90 days to keep this rare. If it still hurts logging rates in the pilot, passkeys are the next step.
- **Legal review** of the privacy notice, including AI processing of label photos and notes, is still open from the brief. It should also cover reminder emails, which US commercial email rules (CAN-SPAM) may apply to.

## Appendix A: test vectors

Hex throughout. Every value in this appendix was recomputed on 2026-11-26 by a throwaway script that follows section 5.3 and section 5.5 step by step, and all of them matched.

### A.1 AES-CMAC, from RFC 4493

Key `2B7E151628AED2A6ABF7158809CF4F3C`

| Message | CMAC |
|---|---|
| empty | `BB1D6929E95937287FA37D129B756746` |
| `6BC1BEE22E409F96E93D7E117393172A` | `070A16B46B4D4144F79BDD9DD04A287C` |

Both were recomputed on 2026-11-26 with an independent AES-CMAC written for the purpose.

### A.2 Tap verification

Each row gives the slot 1 key directly, so these do not depend on our key derivation.

**NXP AN12196, Table 1** (session key only)

- Key `5ACE7E50AB65D5D51FD5BF5A16B8205B`, UID `04C767F2066180`, counter 1
- `SV2` = `3CC30001008004C767F2066180010000`
- Session key = `3A3E8110E05311F7A3FCF0D969BF2B48`

**NXP AN12196, Tables 2 and 4** (full check, empty signature input)

- Key: 16 zero bytes. UID `04DE5F1EACC040`, counter 61
- `SV2` = `3CC30001008004DE5F1EACC0403D0000`
- Session key = `3FB5F6E3A807A03D5E3570ACE393776F`
- Full signature = `E194C7EE12D9F7EE8A65C8331B704386`
- MAC = `94EED9EE65337086`
- In our link format: `/1/04DE5F1EACC040?c=00003D&m=94EED9EE65337086`

NXP publishes this example in encrypted mode. The signature math is the same in plain mode once the UID and counter are known.

**Community plain-mode vector** (from the sdm-backend project, recomputed independently during research)

- Key: 16 zero bytes. UID `041E3C8A2D6B80`, counter 6
- `SV2` = `3CC300010080041E3C8A2D6B80060000`
- Session key = `C16F8EAA1A08E2736E718F1F1FDEF0A2`
- Full signature = `C64B6E000B0603406104B3B047B3EDD3`
- MAC = `4B00064004B0B3D3`
- In our link format: `/1/041E3C8A2D6B80?c=000006&m=4B00064004B0B3D3`

**Large-counter vectors** (added 2026-11-26 after the Phase 1 review)

The published vectors all use counters below 256, so they never exercise the upper two counter bytes. These three were computed with a separate AES-CMAC built on Node's AES, which shares no code with the project and reproduces both published MACs above.

Key: 16 zero bytes. UID `04DE5F1EACC040`.

| Counter | In the link | MAC |
|---|---|---|
| 256 | `c=000100` | `E48779655BECC340` |
| 74565 | `c=012345` | `28B9276CF7C60A3C` |
| 16777215 | `c=FFFFFF` | `A1C2AB3FCAE5BCF9` |

**Do not use** the plain-mode example in AN12196 section 3.4.1 (`uid=04C767F2066180&ctr=000001&c=54A45B2C3A558765`). Its MAC could not be reproduced with any key or input tried. NXP publishes no fully worked plain-mode vector.

### A.3 Key derivation version 1

Computed on 2026-11-26 with Python's standard `hmac` and `hashlib`.

Test master: `000102030405060708090A0B0C0D0E0F101112131415161718191A1B1C1D1E1F`

| Key version | UID | Slot | Tag key |
|---|---|---|---|
| 0 | `04DE5F1EACC040` | 0 | `E351093DB682FBC8FCA7DC80B6378C15` |
| 0 | `04DE5F1EACC040` | 1 | `C4C23121B19AF6FB773C1BD5409085C6` |
| 1 | `04DE5F1EACC040` | 1 | `4BD8E3EFB6678F9C16C5BB94B5B844FB` |
| 0 | `041E3C8A2D6B80` | 1 | `0ED56691DC938747CEDEC047612696AA` |

**End-to-end example**, combining derivation and verification. With the test master, key version 0, UID `04DE5F1EACC040` and counter 1:

- Slot 1 key = `C4C23121B19AF6FB773C1BD5409085C6`
- Session key = `8CA36D7A23AAAF082A87B5AB5635F076`
- Link = `/1/04DE5F1EACC040?c=000001&m=1F143124FB896916`

This test master is public and is for tests only. It must never be used as `TAG_MASTER_V0` in the deployed demo.

## Appendix B: verified facts and sources

Gathered by web research on 2026-11-26. "Primary" means read in the vendor's own documentation.

### iPhone and Android behavior

- An iPhone reading a tag shows a banner the user must tap, then opens the link in Safari unless a native app claims it. Works on iPhone XS and later. Not available with the display off, in Airplane mode, or while the camera is in use. Primary: https://developer.apple.com/documentation/corenfc/adding-support-for-background-tag-reading
- A web app added to the Home Screen cannot receive links. Primary: https://web.dev/learn/pwa/os-integration
- A Home Screen web app does not share storage or sign-in with Safari, apart from a one-time copy of cookies when it is added (iOS 17.2 and later). Primary: https://webkit.org/blog/14787/webkit-features-in-safari-17-2/
- Cookies set by the server are not subject to Safari's 7-day cap on script-written storage. Primary: https://webkit.org/tracking-prevention/
- Web push on iPhone works only for web apps added to the Home Screen. Primary: https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers
- Keyboard dictation works in any text field, so no speech software is needed. Primary: https://support.apple.com/guide/iphone/dictate-text-iph2c0651d2/ios
- A file input with the capture attribute is the lower-risk way to take a photo in a web page.
- Android 17 and later also show an "open link" notification on a tag tap. Primary: https://developer.android.com/develop/connectivity/nfc/nfc

### Tags

- Field lengths, counter byte order, the `SV2` construction, the truncation rule and the counter behavior come from the NXP datasheet NT4H2421Gx and application note AN12196. Primary: https://www.nxp.com/docs/en/data-sheet/NT4H2421Gx.pdf and https://www.nxp.com/docs/en/application-note/AN12196.pdf
- Plain UID mirroring lets every key be diversified per tag. Encrypted mirroring forces one shared key per batch and is recommended by NXP together with Random ID, for privacy.
- AN10922 key diversification equals standard CMAC only for inputs of 16 to 31 bytes. Primary: https://www.nxp.com/docs/en/application-note/AN10922.pdf
- AWS KMS and Google Cloud KMS compute HMAC-SHA256 with a key that cannot be exported. Neither computes AES-CMAC. Primary: https://docs.aws.amazon.com/kms/latest/developerguide/symm-asymm-choose-key-spec.html and https://docs.cloud.google.com/kms/docs/algorithms
- The Python library pylibsdm uses nfcpy and does not talk to PC/SC readers, so it cannot drive the planned USB encoder as it stands. https://codeberg.org/Bergblau/pylibsdm
- The closest thing to a reference verifier is sdm-backend, MIT licensed, verification only. https://github.com/nfc-developer/sdm-backend

### Hosting

- Cloudflare Workers free tier: 100,000 requests a day, 10 ms processor time per request, no sleeping. D1 free: 5 GB. R2 free: 10 GB. Paid plan from $5 a month. Primary: https://developers.cloudflare.com/workers/platform/pricing/ and https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare's rate limiting for Workers is generally available, counts per location and is approximate. Primary: https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
- Supabase's free tier pauses a project after a week without activity and needs a manual restore. Primary: https://supabase.com/pricing
- Resend free tier: 3,000 emails a month, 100 a day. Primary: https://resend.com/pricing
