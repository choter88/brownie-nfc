# Stage 0 roadmap

- Date: 2026-11-26
- Spec: [Stage 0 demo design](../specs/2026-11-26-stage-0-demo-design.md)
- Audience: the founder. This is the plain-language map. The step-by-step plans it points to are written for whoever does the coding.

## How the work is split

The road to the Stage 0 demo has four phases, with Phase 3 done in two parts. Each ends with something you can see working, and each is small enough to review.

On 2026-11-28 the [install handoff MVP spec](../specs/2026-11-28-install-handoff-mvp-design.md) changed the order after Phase 3b. Two steps were added, pilot readiness and real tags, and Phase 4's AI work now waits until the pilot shows a need for it. Later the same day Phase 3b changed too: it gains a public card for anyone who taps, and tune-up reminders are set aside.

Only Phase 1 has a detailed, step-by-step plan today. Each later phase gets its detailed plan when the phase before it is finished, and you approve each one before any of its code is written.

The reason is accuracy. A detailed plan contains the actual code. Code for Phase 3 depends on files that Phase 1 and Phase 2 create, so writing it now would mean guessing at things that do not exist yet. Planning one phase ahead keeps every plan checked against real, working code.

## The phases

| Phase | What gets built | What you will see when it is done |
|---|---|---|
| 1. Tag identity | The project itself, tap verification, key derivation, the tag registry, tap passes, the simulator, and a first deployment | On the deployed demo you press "Tap" in the simulator, scan the QR with your phone, and the phone shows "Verified tap". Scanning the same code again shows it as not verified |
| 2. Accounts and records | Sign-in by email code, the demo provider and tech, the access rules, the system page, tag setup and visit logging with typed fields and photos | A tech can set up a tag and log a visit end to end, typing the details by hand |
| 3a. Tech side | Sign-in and photo hardening before strangers can sign in, kinds version 2 with filter size and quick checks, the "new install" box, next due dates, warranty registration, and the product name | A tech sets up a tag as a new install, and the system page shows when it is next due, the warranty deadline with "Mark registered", and quick checks |
| 3b. Homeowner side | Email from brownietag.com, the handoff QR and email invite, claiming a home, the homeowner's home page, "Request service", the provider's page with its due list and invites, and the public card that anyone who taps sees. Moved here from Phase 4 on 2026-11-28: the demo data script and the phone checklist | All five demo scenes work, without AI. This is the demo for provider meetings |
| Pilot readiness (MVP step 3) | Editing a system's details after setup, a script that adds a real provider and its techs, a privacy page, the remaining rate limits (moved from Phase 4), the production site at brownietag.com, and the pilot's database queries | A real shop's tech can sign in on brownietag.com, and a typo in a serial number can be fixed |
| Real tags (MVP step 4) | Keys for real tags, the tag registration endpoint, the chip setup tool, the printed label, and bench tests on the founder's own equipment | A real tag on the founder's furnace opens its page from a tap, verified, and from a scan |
| 4. AI, waiting | The label reader, note to card, fallbacks, the daily cap and the model timing comparison. Set aside on 2026-11-28 until filling in details by hand becomes the bottleneck or provider meetings show the demo needs it | Label photos fill in the setup card, and notes become log cards |
| Reminders, waiting | Sending a tune-up reminder with one press, and the stop link. Set aside on 2026-11-28 because every due date in the pilot falls about a year out | Built before the first real due date, or sooner if provider conversations ask for it |

Phase 1 plan: [2026-11-26-phase-1-tag-identity.md](2026-11-26-phase-1-tag-identity.md)

Phase 2 plan: [2026-11-26-phase-2-accounts-records.md](2026-11-26-phase-2-accounts-records.md)

Phase 3 was split in two on 2026-11-27, by side, because it had grown larger than Phase 2. 3a needs no domain, and 3b's pages use what 3a adds, so no page is built twice. 3b gets its detailed plan after 3a is merged.

Phase 3a plan: [2026-11-27-phase-3a-tech-side.md](2026-11-27-phase-3a-tech-side.md)

## What each phase needs from you

| Phase | Your part | Cost |
|---|---|---|
| 1 | Sign in to Cloudflare once from the terminal. Run two commands that create secrets, so they never pass through the AI. Scan a QR with your iPhone and the borrowed Android phone. Decide whether to keep a private copy of the code on GitHub | $0 |
| 2 | Decided on 2026-11-26: the provider is "Demo Heating & Air", your main address plays the tech, and the same address with +office plays the office. Turn on R2 in the Cloudflare dashboard, create a Resend account with your main address, load the demo provider with one command, and do the iPhone check | $0. Turning on R2 may ask for a card on file |
| 3a | Decided on 2026-11-27: the name is Brownie, at brownietag.com, and Phase 3 is split by side. Approve the quick-check wording with the plan. Apply the migration, deploy and do the iPhone check | $0 |
| 3b | Buy brownietag.com at Cloudflare Registrar and verify `mail.brownietag.com` with Resend, so sign-in codes and invites reach addresses other than yours. Play the homeowner on a second email address. Confirm the gift wording on the handoff and the wording on the public card. Give the demo provider a phone number for the call link. Order the Stage 1 kit (USB encoder and 10 secure on-metal tags) when this phase's plan is approved | About $11.20 a year for the domain, and about $80 to $100 for the kit |
| Pilot readiness | Write the privacy page and decide when a lawyer reviews it. Tell each pilot shop that you are added as an office member so you can fill in details. Approve the paid Cloudflare plan for the production site | $5 a month |
| Real tags | Create the real-tag master key with one command and keep one offline copy in a password manager. Run the chip setup tool and the bench tests on your own equipment. Print the labels | Pilot tags, about $100 to $360 depending on the open vendor quote, and about $20 for label sheets (unverified) |
| 4, waiting | Create a Claude API account and add a few dollars of credit. Photograph the labels on your own equipment for the accuracy check. Choose the model from the timing results | A few dollars of API credit |

## Order and dependencies

The phases run in order. Phase 2 needs the tap passes from Phase 1. Phase 3 needs the records and sign-in from Phase 2. Phase 4 adds AI to screens that already work by typing, which is why AI comes last: every flow has a working manual path before AI is added on top.

Pilot readiness needs Phase 3b's homeowner pages. Real tags need the production site from pilot readiness, because a real chip's link points at it for good. Writing the first real chip freezes the link format, the key scheme and the tag address.

## Phase 1 status

Done on 2026-11-26 and merged into `main`. The demo runs at https://tap-demo.peter-hyung-cho.workers.dev, and results are in [docs/measurements.md](../../measurements.md).

## Phase 2 status

Done on 2026-11-27. On the deployed demo a signed-in tech set up a tag with a photo and logged visits verified on site, from an iPhone. Results are in [docs/measurements.md](../../measurements.md). The plan records each change made during execution under its task.

## Phase 3a status

Deployed on 2026-11-28 and merged into `main` on 2026-12-04. That day the founder checked a new install on the iPhone: filter size, next due, the warranty deadline with "Mark registered", and quick checks. Timing and processor measurements are taken with the homeowner side, in [its plan](2026-12-04-homeowner-side.md), Task 7.

The meeting with Air Concepts changed the order after Phase 3a. See the [Air Concepts demo spec](../specs/2026-12-04-air-concepts-demo-design.md): the homeowner side first, then look and feel, demo data, demo stickers, weak signal and the label reader.

## Phase 3b status

Done on 2026-12-06 and merged into `main` the same day, as plan 1 of the Air Concepts demo. The demo runs at https://demo.trybrownie.com and sends email from mail.trybrownie.com. On it a tech handed a new install to a homeowner by email, the homeowner claimed the home and asked for service, the request reached the office, and a stranger saw only the public card. Results are in [docs/measurements.md](../../measurements.md).

Not done in the phone check, and where it goes: the timed visit, dictation, the phone's offer to fill in the emailed code, and processor time on the signed-in pages are taken at the rehearsal in plan 2. The Android check is part of plan 2.

Moved on, not done here: stopping a stranger from blocking someone's sign-in goes to pilot readiness. The demo data script, the phone checklist, look and feel, demo stickers, weak signal and the label reader are plan 2 of the demo.

Built between plan 1 and plan 2, in [its own short plan](2026-12-06-demo-sign-in.md): demo sign-in. One press makes a device the Tech, the Homeowner or the Office, a phone is unlocked by a one-time code, and every signed-in page says who is signed in. It exists only on this computer and on the demo. Merged into `main` on 2026-12-06.

## Notes carried into the demo's plan 2

From plan 1's reviews and the founder's phone check (2026-12-04 to 2026-12-06).

Before the meeting:

- **Double presses.** A second press of Confirm on setup skips the handoff page. Two presses at once of a corrected invite can leave the tech on a handoff address that no longer works. Disable the button once pressed.
- **Sign out takes two presses** on the claim page and on `/home`. The blank-tag page already does it in one.
- **Public card wording for an owner who is signed out.** It tells them to ask for an invite. "Your home? Sign in." would reveal that the home is claimed. The founder decides the wording.
- **Office page:** show when an invite is already out, and label the button as a new invite. A member who also owns a home does not see that home's systems there.
- **Setup page:** hide the homeowner's email box unless "A new home" is chosen. Today an address typed for an existing home is dropped without a word.
- **Service request email:** collapse spaces in the name, tighten the phone pattern, and quote or move the message so typed line breaks cannot pass as lines of the email. After a failed send, check whether the entry was recorded anyway.
- **Pages with nothing to show:** `/home` shows a provider header when no system has a provider; "Request service" shows on a system with no provider and leads to a refusal; the "too many requests" page says "call them" when the provider has no phone; an owner with no stored name gets awkward wording.
- **Tests still missing:** "Brownie" appears once on the public card; two homes' headings on `/home`; systems with different providers; a system with no provider.
- **Demo data must write a grant row for each system,** or the office page lists nothing. The provider is still named "Demo Heating & Air" until the demo data loads.
- **The reset command** must delete `invites` before `places` and `people`, and must keep the three demo people and their sessions (see the demo sign-in plan).
- **One address.** Do every setup from `demo.trybrownie.com`, so emailed links, sticker links and sign-ins all carry that name. A device signed in at the workers.dev address is a stranger at the other.
- **A larger logo.** The one in use is 191 by 61 pixels.
- **Sender name on emails.** "Brownie" today. Decide whether the shop's name serves the homeowner better.
- **The night-before checklist** starts with: replace the admin token, sign the three demo people out, unlock the laptop, scan the phone, press each role and read the small print.
- **At the rehearsal, with a recording running:** the timed visit, dictation, the phone's offer to fill in the emailed code, and processor time on every signed-in page.

For pilot readiness, not the demo:

- The limit of three service requests a day is not exact: ten at the same instant all passed. Reserve a slot before sending.
- Cap invite emails per home per day, and sign-in codes per address per day.
- `normalizeEmail` lets through `<`, `>`, `,`, `;` and `"`.
- Claim links appear in the request log. A wrong claim cannot be undone in the app.
- Record the address an invite is going to before sending it. Today a send that reports failure but was delivered keeps the same link on the corrected send.
- Phone numbers with an extension make a wrong call link.
- The page heading uses the system's stored name. Switch to the kind's name when renaming arrives.
- The office page picks systems by one column and homes by another. They differ if the service button ever moves to another provider.
- Due months are worked out in UTC and shown in the viewer's time zone.
- Emailed links and the logo's address follow the name the request came in on. Fix it to one name when the permanent domain is chosen.
- The "do not index" header is not on static files such as logos.
- The founder owns trybrownie.com, not the brownietag.com in the specs. The permanent tag address is decided again before any real chip is written.

## Notes carried into Phase 2, settled

- ~~One tap pass per browser.~~ Kept on purpose. Tapping, logging, then tapping the next system is never affected. A visit logged on an older tap shows "Not verified on site" and one more tap fixes it.
- ~~The iPhone camera did not keep the pass between scans.~~ Checked on 2026-11-27: the iPhone kept the pass through sign-in, and kept the sign-in between camera scans.
- ~~`tags.thing_id` has no foreign key.~~ Added by migration 0002, which rebuilt the table and kept every tag and counter.
- ~~Cookie settings are written twice.~~ One helper, `src/cookies.ts`.
- ~~`src/env.ts` repeats the generated `Env` type.~~ `Bindings` is now built from it.
- ~~The error page passes every framework error through.~~ Only refusals below 500 keep their own response.
- ~~A rejected cross-site form shows "Forbidden".~~ It shows a page in plain words.
- ~~Expired tap passes are never deleted.~~ Each new pass clears them. Sign-in codes and sessions are cleared the same way.
- ~~The temporary `/setup` page.~~ Replaced by the real setup page.
- **Processor time on the free plan.** Still open. The system page used 20 and 24 ms on its first loads, against a 10 ms limit. Re-measure before the first provider meeting.

## Notes carried into Phase 3

From the provider value changes approved on 2026-11-26 ([proposal](../specs/2026-11-26-stage-0-provider-value-changes.md)).

- **Start after Phase 2 merges.** Two changes touch Phase 2's finished work: the "This is a new install" checkbox on the setup page, and kinds version 2. Make them on Phase 3's branch, not Phase 2's.
- **One additive migration:** seed kinds version 2 and add `places.reminders_off_at`. The `logs` table already accepts the new entry types.
- **Changed on 2026-11-28:** `places.reminders_off_at` waits with reminders. Phase 3b adds the public card instead (Stage 0 spec, section 7).
- **Phase 2's setup form shows every kind's fields at once,** so "Filter size" would appear for a water heater and be dropped on save. Decide whether to show fields per kind.
- **The demo data script (Phase 3b since 2026-11-28)** needs a system due in the next 60 days and a new install awaiting registration, so scene 5 and the warranty line have something to show.

From Phase 2's reviews and its iPhone check (2026-11-27).

- **Log time.** The first verified visit took 44 seconds from tap to Confirm, against the 30-second target. Time it again with a practised hand before Phase 4 adds the AI step.
- **Open security hardening, safe until strangers can sign in:** remove photos never attached to anything, read uploads with a size cap even when no size is declared, stop a stranger from blocking someone's sign-in for 15 minutes, and end an older session when the same person signs in again. All matter once Phase 3 sends codes to any address.
- **Indexes** on `things(place_id)`, `places(owner_person_id)` and `sessions(person_id)`, for the homeowner and provider pages.
- **A product question.** A provider's tech who owns the home gets the owner view, and the owner view cannot log visits. Decide whether a solo contractor logging on their own home matters.
- **The lock file is out of step with `package.json`,** so `npm ci` fails. `npm install` works. Refresh the lock file in its own commit.
- **Not recorded in the iPhone check:** the iOS version, whether the phone offered to fill in the emailed code, and dictation.

## Notes carried into Stage 1

- Confirm against the NXP datasheet that a chip's first read uses counter 1. The code rejects counter 0.
- Phone checks still to do: the borrowed Android phone, and recording the iPhone's iOS version.

## What happens after Stage 0

Changed on 2026-11-28 by the [install handoff MVP spec](../specs/2026-11-28-install-handoff-mvp-design.md). The pilot runs with one provider per home, so pilot readiness and real tags come first, each with its own plan. The spec for a second provider logging on an existing tag, anonymized history, provider signup and swapping the service button follows if the pilot goes well. Until then the pilot does not test the brief's second-provider kill criterion.
