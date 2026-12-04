# Install handoff MVP: what we build and how

- Date: 2026-11-28
- Status: Approved by the founder on 2026-11-28, with recommendations 1 to 6 and 8 in section 14 accepted as written. Later the same day the founder approved two changes to Phase 3b: the public card and setting reminders aside (decisions 9 and 10). Decision 7 (when a lawyer reviews the privacy page) is still open. Nothing here is built yet.
- Builds on: [Stage 0 demo design](2026-11-26-stage-0-demo-design.md), [provider value changes](2026-11-26-stage-0-provider-value-changes.md), [Stage 0 roadmap](../plans/2026-11-26-stage-0-roadmap.md)
- Sources: [brief](../../brief.md), [market scan](../../market-scan.md), [measurements](../../measurements.md), the repository as of 2026-11-28, and the conversation of 2026-11-28
- Audience: the founder. Each build step below gets its own detailed plan, approved before any of its code is written.

## 1. The MVP in one paragraph

A provider's installer puts a Brownie tag on a system at a new install or a tune-up. Setup is a tap and two photos. The homeowner gets a link to one card: what the system is, who installed it, the warranty, the last visit, when it is next due, and a "Request service" button that goes to that provider. The provider gets service requests by email and a list of what is due. Anyone else who taps the tag, in a claimed home or not, sees a public card: who maintains the system with a tap-to-call number, the make and model, the filter size, when it is next due, and quick checks.

- **One trade:** HVAC, plus water heaters where the same shop does both.
- **One moment:** a new install or a maintenance plan tune-up.
- **One provider per home.** No second provider, no swapping the button.
- **Real tags** on real equipment, in three pilot shops, about 30 tags each.

## 2. Why this narrow

The tag carries two products.

| | A: a better service sticker | B: a service book for the house |
|---|---|---|
| Who wants it | The provider | The homeowner |
| Works with one provider | Yes | No, it needs many |
| Evidence | Sellable today | The market scan says providers resist it |

- **The MVP sells A only.** It has to be worth it to one shop with nobody else on the platform.
- **It is built so it can grow into B.** The homeowner owns the record and keeps it after a switch. Those rules stay, and they are why a homeowner keeps the card instead of ignoring one more company portal.
- **What the MVP does not test:** the growth loop, where a second provider finds a tag and logs. See section 5 and section 12.

## 3. What the MVP includes

| Piece | Status on 2026-11-28 | Comes from |
|---|---|---|
| Tap verification, tag registry, simulator | Built, on `main`, deployed | Phase 1 |
| Sign-in by email code, tag setup, visit log, photos | Built, on `main`, deployed | Phase 2 |
| Sign-in and photo hardening, per-kind fields, "new install" box, next due, warranty registration, quick checks, the name Brownie | Code written on the branch `phase-3a-tech-side`. Not deployed, not checked on the iPhone, not merged | Phase 3a, tasks 1 to 6 |
| Homeowner invite and claim, home page, Request service, provider page with due list, the public card, email from brownietag.com | Specified, not planned in detail, not built | Phase 3b |
| Fixing or filling in a system's details after setup | Not specified | New, section 6 step 3 |
| Adding a real provider and its techs | Not specified (the demo provider is loaded by a script) | New, section 6 step 3 |
| A privacy page | Not specified | New, section 6 step 3 |
| A production environment, separate from the demo | Named in the Stage 0 spec, not built | New, section 6 step 3 |
| Real tags: chip setup tool, keys for real tags, the printed label | Interface only in the Stage 0 spec | New, section 6 step 4 |

## 4. What it leaves out

| Left out | Why | Comes back when |
|---|---|---|
| AI label reader and AI note-to-card (most of Phase 4) | The tech can already skip typing: only the kind and the unit photo are required. Someone fills in the model and serial from the label photo afterwards (step 3). At about one new tag a day across the pilot, that is minutes of work | Filling in by hand becomes the bottleneck, or a provider meeting shows the demo needs it |
| A second provider logging, anonymized history, swapping the button | Product B. Already outside Stage 0 | The spec that follows the pilot |
| Provider self-signup | Three shops can be added by a script | More shops ask than a script can handle |
| Billing and the retention add-on | The pilot is free | A pilot shop wants to keep going |
| Tune-up reminders, sent by hand or automatically | Every due date in the pilot falls about a year out, so they would only ever run in demos. The design is kept in the Stage 0 spec, section 8.7 | Before the first real due date, or sooner if the first conversations show reminders are what owners want |
| Offline log queue, web push, SMS, export, home transfer, re-linking a tag | Already outside Stage 0 | The resilience spec |
| A managed key service | See section 5 and decision 2 | Before factory-made tags |

## 5. Where this differs from the brief and the Stage 0 spec

The brief asks for challenges to be stated before a decision is worked around. Each row was a challenge for the founder to accept or reject. All were accepted on 2026-11-28 (section 14).

| The brief or spec says | This spec proposes | Reason |
|---|---|---|
| The Stage 0 demo, AI included, is finished before recruiting providers | Conversations start now. Demos start when Phase 3b is merged. AI waits | The open doubts in the market scan are about what shops and homeowners want. Only conversations settle them, and the list of 160 shops has no conversations recorded yet |
| A label photo does the setup work | The photo is taken at setup and the details are typed from it later, by the founder | It is faster for the tech than waiting for AI and correcting it in an attic. The measured log time is 44 seconds against a 30 second target |
| The master key lives in a managed key service once past local prototyping | For pilot tags only, the master is a secret held by Cloudflare, under its own key version | A key service adds an account, a network call on every tap and setup time, for about 90 tags whose only protected value is the "verified on site" marker. Key versions exist so later tags can use a key service without touching these |
| One tag: secure, on metal, outdoor rated, with a QR code printed on it | For the pilot, a stock on-metal secure tag plus a separately printed weatherproof QR label | Custom printed tags come with minimum orders. The vendor quote is still open |
| The launch pitch is a shared record that any provider can log to | The pitch is the install handoff. The shared record is true and stated, not led with | Section 2 |
| Kill criterion: stop if no second provider logs on a tagged home within 6 months | This pilot cannot test it, because a second provider sees only the minimal card | The pilot tests whether A stands alone. The loop needs the next spec |
| Hardware purchases wait until software proves them necessary | Order the Stage 1 kit when the Phase 3b plan is approved | About $100 retires the two unverified hardware risks while software is still being built, so no shop waits on them |
| A stranger tapping a tag sees a minimal card | Anyone who is not the owner or the provider sees a public card: the provider's name with a tap-to-call number, the make and model, the filter size, the next due month and quick checks. History, notes, other photos, the serial number and warranty status stay private | The provider otherwise gets value only from homes whose owner claimed. At the brief's 50% claim target, half the tags would do less than a paper sticker. It also serves a spouse or tenant who never claimed |
| The provider sends a tune-up reminder with one press (approved on 2026-11-26) | Set aside. The next due date stays on the card and in the provider's due list | Nothing in a 90 day pilot falls due, so reminder emails would only run in demos |

## 6. How we build it

Four steps, in order. Each ends with something the founder can see working.

| Step | What gets built | What you see when it is done | Size |
|---|---|---|---|
| 1. Finish Phase 3a | Nothing new. Deploy, iPhone check, measurements, merge | On the deployed demo, a new install shows its next due date, warranty deadline and quick checks | Small. The plan's Task 7 |
| 2. Phase 3b | The homeowner side, with the public card added and reminders set aside, plus demo data | All five demo scenes work without AI. This is the demo for provider meetings | About the size of Phase 2 |
| 3. Pilot readiness | Edit details, add a provider, privacy page, rate limits, the production environment | A real shop's tech can sign in on brownietag.com, and a typo in a serial number can be fixed | Smaller than Phase 3a |
| 4. Real tags | Keys for real tags, the tag registration endpoint, the chip setup tool, the label | A real tag on the founder's own furnace opens its page from a tap, verified, and from a scan | Small in code. The first step that waits on hardware |

**How each step runs,** the same as Phases 1 to 3a:

- A detailed plan is written and the founder approves it.
- Work happens on its own branch in its own folder (a git worktree), so `main` always holds working code.
- Every task ends with all tests passing, then a commit.
- The step ends with a deploy, a check on the iPhone, and a merge into `main`.
- Applying a database change, deploying and pushing each need the founder's yes at the time.

### Step 1: finish Phase 3a

- Run Task 7 of the [Phase 3a plan](../plans/2026-11-27-phase-3a-tech-side.md): apply migration 0003 to the demo database, deploy, check on the iPhone, record measurements, merge.
- Time the visit log again with a practised hand. The first attempt was 44 seconds.

### Step 2: Phase 3b, the homeowner side

- Build it as the Stage 0 spec describes in sections 7, 8.4, 8.5 and 8.7. Those sections now carry the two changes below, approved on 2026-11-28.
- **Added: the public card.** Anyone who taps and is not the owner or the provider sees who maintains the system with a tap-to-call number, the make and model, the filter size, the next due month and the quick checks. The demo provider needs a phone number on file for the call link.
- **Set aside: sending reminders and the stop link.** The next due date stays on the card, and the provider's due list stays because the 60 day warranty deadlines need it.
- **Moved here from Phase 4:** the demo data script (a system due in the next 60 days, and a new install awaiting registration) and the phone checklist. Provider meetings need both, and neither depends on AI.
- **Not moved:** the label reader, note-to-card, the daily cap and the model timing comparison.
- Re-measure processor time on the system page. It went over the free plan's limit twice on first loads (20 and 24 ms against 10 ms).

### Step 3: pilot readiness

Everything a real shop needs that a demo does not. All of it is new and needs a plan.

**3.1 Edit a system's details**

- Today nothing can change a system's details after setup. A wrong serial number stays wrong.
- A member of a provider with a grant on the system gets an "Edit details" form on the system page. The label photo is shown beside the fields.
- Saving writes a `correction` log entry holding the earlier and the new values, and updates the system in the same database transaction. Nothing is lost: the earlier values stay in the entry. The `correction` entry type already exists in the code and nothing writes it yet.
- Only details change. The kind and the home do not.
- **How the founder fills in details during the pilot:** the founder is added as an office member of each pilot shop, under a separate address per shop, and each shop is told. Access still goes through the one access function, so there is no admin back door to build or to guard.

**3.2 Add a provider and its techs**

- A script the founder runs, extending the existing demo seed script: provider name, contact email, phone number for the public card's call link, and each tech's email.
- No signup page.

**3.3 A privacy page**

- One plain page, linked from sign-in and from the invite email: what is stored (email, name, photos of equipment, notes), who sees it, that the homeowner owns the record, and how to ask for deletion.
- The founder writes it. Legal review is still open from the brief and is decision 7.

**3.4 Rate limits**

- The remaining rate limits listed for Phase 4 move here. They must be in place before strangers hold real tag links.

**3.5 The production environment**

- A second deployment at `brownietag.com` with its own database and photo storage, `ENV` set to `production`. The simulator and test keys already refuse to work there.
- The demo stays at `demo.brownietag.com` with disposable data.
- Before the first real record: confirm how far back Cloudflare can restore the database, and write down how photos would be recovered.

**3.6 Pilot numbers**

- One file of database queries, run by hand: tags set up per shop, share of homes claimed, visits logged, tap-to-confirm time, service requests, registrations marked.
- No analytics are built.

### Step 4: real tags

This is the brief's Stage 1, cut to what the pilot needs. Byte-level chip settings belong to this step's plan and must be checked against NXP's datasheet and application note AN12196.

**4.1 The permanent decisions**

Writing the first real chip freezes these. They cannot change afterwards without replacing tags.

- **Link format version 1,** as built.
- **Key derivation version 1,** as built.
- **The tag address.** Proposed: `https://brownietag.com/1/{UID}`, the same address as the app. The tap pass then works as it does today, and the one-time token that a separate tag domain would need (Stage 0 spec, section 5.7) is never built. A short link also keeps the QR code's squares large, which is what lets it survive dirt.

**4.2 Keys for real tags**

- Real tags get key version 1, with its own master. The code already reaches every key through one function, so this is configuration plus tests.
- Proposed for the pilot: the master is created by a command that sends random bytes straight into Cloudflare's secret store. It never appears on screen or in a file.
- **Risk to decide on:** if that secret is ever lost or overwritten, pilot tags still open their pages but can never be verified again. One offline copy in a password manager trades a little secrecy for recovery. See decision 2.

**4.3 Registering a tag**

- One new endpoint, as the Stage 0 spec's section 5.10 describes: the chip setup tool sends a chip's UID over an authenticated connection, and the server records the tag as `hand`, key version 1, and returns its five keys and the link.
- It returns keys only while the tag is still blank. Once a tag is set up on a system, its keys can never be fetched again.

**4.4 The chip setup tool**

- A small Python script on the founder's Mac, using the USB encoder from the brief (Identiv uTrust 3700 F) through pyscard.
- For each chip: read the UID, ask the server for keys, write the link, turn on the chip's signed-link feature, replace all five factory keys.
- **Check first, about an hour:** whether an existing free app can do this with our own keys. If one can, the script may not need to exist. This is unverified.
- **Expect to lose chips.** A mistake while changing keys can lock a chip for good. Plan to spend two or three of the first ten on mistakes.
- Carried from the roadmap: confirm a chip's first read uses counter 1, and that the encoder works on this version of macOS.
- Done when: a chip set up by the tool, tapped with the iPhone and the borrowed Android phone, shows "Verified on site", and a second open of the same link does not.

**4.5 The label**

- Pilot label: a weatherproof printed label with the QR code, "Tap or scan", and the provider's name, placed over or beside the tag.
- The QR is the same link without the signature, so it can be printed more than once. A second copy by the thermostat or filter grille costs nothing to build, and it opens the public card for anyone in the household with no sign-in. See section 7.

**4.6 Bench tests, on the founder's own equipment**

- Read distance on a steel cabinet, with and without the printed label over the tag, on both phones.
- A tag on the outdoor condenser and one in the attic, checked weekly.
- Results go in [measurements](../../measurements.md).

## 7. The tag: technology and placement

**NFC and QR together, on one label.** Neither alone.

| | NFC (secure chip) | QR |
|---|---|---|
| Proof of presence | Yes. Each tap carries a one-time signature | No. A photo of the code works from anywhere |
| Works in the dark, by touch | Yes | Needs light and a clear view |
| Works from a few feet away | No. Expect a centimeter or two on metal, to be measured in step 4 | Yes |
| Everyone knows how | Not yet | Yes |
| Can be reprinted on an invoice, a magnet or a second sticker | No | Yes |
| What kills it | Adhesive failure, moisture, heat | Sun and abrasion, unless printed on polyester under a clear laminate |

- **Fading is not the reason to choose NFC.** A well printed label outlasts the equipment. The reasons are proof of presence and the feel of a tap.
- **Expect QR to carry many of the real reads.** The Stage 0 spec already allows logging by QR, marked "not verified on site".
- **Nobody is sold "NFC".** Providers buy a customer who calls back. Homeowners buy knowing their system.

**Which systems first.** Rank by how often a pro visits, what a visit is worth, and whether the homeowner can reach the tag.

| System | Usual spot | Homeowner can reach it | In the pilot |
|---|---|---|---|
| Furnace or air handler | Attic, closet, garage | Often not | Yes |
| AC condenser, heat pump | Side yard | Yes | Yes. The hardest environment: sun, hose, coil cleaner |
| Water heater, tankless | Garage, outside closet | Yes | Yes, where the shop does both trades |
| Water softener, filtration | Garage | Yes | Later. Frequent service makes reminders valuable |
| Pool equipment | Equipment pad | Yes | Later. Chemicals, and weekly visits |
| Garage door, panel, EV charger, appliances | Mostly garage | Yes | No. Visits are rare |

**Placement rules for the pilot:**

- On the fixed cabinet, next to the data plate. Not on a removable service panel.
- Away from the flue and other hot surfaces.
- **The tag on the unit serves the tech.** A homeowner with a dead AC is standing at the thermostat. Their way in is the link in their email and on their phone, and optionally the second QR copy by the thermostat, which shows the public card to anyone in the household. Ask pilot homeowners which they used.

## 8. Costs

Prices come from the brief and the Stage 0 spec and must be re-checked before anything is paid for.

| Item | Cost | When |
|---|---|---|
| The domain brownietag.com | About $11.20 a year | Step 2 |
| Encoder plus 10 secure on-metal tags | About $80 to $100 | Ordered when the Phase 3b plan is approved (decision 4) |
| About 90 pilot tags | Not known. Between about $100 and $360, depending on the open vendor quote | When the first shop says yes |
| Weatherproof label sheets | About $20, unverified | Step 4 |
| Cloudflare's paid plan, production only | $5 a month | Step 3 (decision 5) |
| Email (Resend free plan) | $0 | |
| Claude API | $0. AI is left out | |

The founder pays for pilot tags. A shop's cost in the pilot is its techs' time.

## 9. The pilot

- **Who:** three owner-run shops in north Orange County doing HVAC, or HVAC and plumbing, that do not run ServiceTitan. Of the 160 shops in [the prospect list](../../pilot-prospects-oc.csv), just over 100 are HVAC, plumbing or water heater shops that show no ServiceTitan on their website.
- **The offer:** 30 free tags per shop, for the next 10 installs and the next 10 to 20 tune-ups. The founder is on site or on the phone for the first setup.
- **Why tune-ups as well as installs:** a new system rarely needs service in its first 90 days, so installs alone produce few visit logs and few service requests.

**What it measures in 90 days:**

| Measure | Target |
|---|---|
| Median tap-to-confirm time for a visit log | Under 30 seconds (from the brief) |
| Share of tagged homes the homeowner claims | 50% or more (from the brief) |
| Share of the shop's installs in the period that got a tag | To be set with each shop. It needs the shop's own job count |
| Warranty registrations marked before day 60 | Recorded, no target |
| The shop asks for more tags | Yes, from at least two of three |

**What it cannot measure:**

- Reminders. They are not built, and every due date in the pilot falls about a year out.
- Calls made from the public card. A phone call leaves no trace in the app. Ask each shop whether customers mention the tag.
- The brief's "80% of visits logged". A tagged system is unlikely to get a second visit within 90 days.
- A second provider logging. Not built.
- Willingness to pay. Ask each owner what it would be worth, and record the answer.

## 10. The pitches

**Provider, to the owner of a shop with 2 to 10 trucks:**

> When your customer's AC quits three years from now, will they remember who installed it? I make a tag your installer puts on the unit. The customer taps it and sees the system, the warranty, what you did, and one button that requests service from you. It also tells them when a tune-up is due. Setup is a tap and two photos. I'm looking for three shops in north Orange County to try it free on their next ten installs.

| They say | Answer |
|---|---|
| "I already have stickers and Housecall Pro." | A sticker is a phone number. This is the history, the warranty and the next due date, on the unit and in their phone. Keep your software. This does not schedule or invoice |
| "Can the next company use it?" | Yes. The record is the homeowner's, which is why they keep it. You hold the button until they change it. Today they can already call anyone, and they do not remember you |
| "My guys won't do it." | It is one tap and two photos, at a job where they already photograph the data plate |
| "Does it remind them?" | It shows when the tune-up is due every time they tap. Reminder emails are not built yet. They come before your first tune-ups fall due |
| "What if the customer never signs up?" | The tag still shows your name and number, the system and when it is due to anyone who taps it |
| "What does it cost?" | Nothing in the pilot. I am still working out pricing and want to hear what it would be worth to you |

**Homeowner, said by the tech at handoff.** This is the wording already in the Stage 0 spec, section 8.2, and it does not change here:

> We put a smart tag on your furnace. Tap it any time to see its history, warranty and when it's due. It's yours, free, even if you ever switch companies.

**Homeowner, from the founder directly:**

> Do you know how old your water heater is, or who last worked on your AC? Brownie is a small tag on each system. Whoever works on it taps the tag and leaves a note, like the service book for a car. You see the age, the warranty, the history and who to call. It's free, and it stays with the house.

When a homeowner says they would want it, ask who their HVAC company is. "Your customer asked for this" is the strongest opening line to a shop.

## 11. Outreach before the build is finished

| When | What the founder can show | Goal |
|---|---|---|
| Now | The tech flow on the deployed demo, and a picture of the homeowner card | Learn. 15 shop conversations and 10 homeowner conversations. Ask how they handle install handoff, warranty registration and plan renewals before showing anything |
| After step 2 | The full five-scene demo | Recruit. Ask for a second meeting |
| After step 4 | A real tag on real equipment | Start the pilot |

- **Homeowners to talk to first:** people who replaced a system or bought a house in the last two years.
- **Signal to continue:** 3 of 15 shops ask for tags without being pushed.
- **If shops shrug:** look at buyers who own many systems and hire many vendors, such as small landlords and property managers. They can require a tap as a condition of the job, which removes the question of why a provider would log.

## 12. Risks

- **The loop is untested.** This MVP can succeed while the growth bet stays unproven. A pilot that goes well is a reason to build the second-provider spec, not proof of the business.
- **Slow signal from installs.** Covered by adding tune-ups, but 90 days may still show few service requests.
- **No signal in attics and garages.** There is no offline queue. A tech with no bars cannot log at the unit. Ask pilot techs how often it happens before building anything.
- **The founder becomes part of the product.** Filling in details by hand works at one tag a day and not at twenty. That is the point at which the label reader comes back.
- **The hardware unknowns** from the Stage 0 spec's section 17 still stand: the encoder on this macOS version, and an outdoor-rated tag at a known price.
- **Real people's data arrives at step 3.** The privacy page is written by the founder, not a lawyer, unless decision 7 says otherwise.
- **The demo is weaker without reminder emails.** The founder approved reminders on 2026-11-26 as the change that carries the money. If the first conversations show reminders are the hook, build them before recruiting.
- **The public card is open to anyone at the unit,** including another company's tech. They see the make, model and next due month, which the data plate and the sticker already give away, and nothing private.

## 13. Backward compatibility

- **Step 4 is the point of no return for tags.** After the first real chip, the link format, the key derivation and the tag address are permanent.
- **Step 3 is the point of no return for records.** The production database is never disposable. From then on every database change must be additive, and anything that could lose history must be called out first.
- **Pilot tags keep key version 1 for life.** A later move to a key service uses a new key version for new tags and changes nothing for these.
- **The demo is unaffected.** Its database stays disposable, and simulated tags stay on key version 0.
- **Edit details is additive.** It writes a new entry type that already exists in the code's list and needs no change to existing rows.
- **The public card can only grow by decision.** A QR link never changes, so once real tags are in homes, anything added to the public card is visible to anyone who ever photographed a label. A new field stays private until it is added to the public list on purpose.

## 14. Decisions

**Decided on 2026-11-28:** the founder accepted recommendations 1 to 6 and 8 as written, and later the same day decisions 9 and 10. Decision 7 is still open. It must be settled before step 3 puts a real homeowner's data on the production site.

| # | Decision | Recommendation |
|---|---|---|
| 1 | Leave the AI label reader and note-to-card out until the pilot shows a need | Yes. The founder fills in details from label photos |
| 2 | Pilot tag master key as a Cloudflare secret instead of a managed key service, and whether to keep one offline copy | Yes to the secret, and yes to one copy in a password manager |
| 3 | The permanent tag address `https://brownietag.com/1/{UID}`, same address as the app | Yes |
| 4 | Order the Stage 1 kit when the Phase 3b plan is approved, earlier than the brief's rule | Yes |
| 5 | Pay $5 a month for Cloudflare's paid plan on production | Yes, for production only. The demo stays free |
| 6 | The pilot offer: three shops, 30 free tags each, installs plus tune-ups, pricing not discussed beyond "what would it be worth" | Yes. The open pricing question from the provider value changes stays open |
| 7 | Legal review of the privacy page before the first real homeowner, or after the pilot | The founder's call. It is a legal risk this spec cannot weigh |
| 8 | Accept that this pilot does not test the second-provider kill criterion | Yes, and write the second-provider spec next if the pilot goes well |
| 9 | Replace the minimal card with a public card for anyone who is not the owner or the provider. This goes against the brief | Yes |
| 10 | Set tune-up reminders and the stop link aside until before the first real due date | Yes. A closer call than decision 9, because the demo loses its reminder scene |

## Effect on the roadmap

Made on 2026-11-28, with the approval, in the [roadmap](../plans/2026-11-26-stage-0-roadmap.md).

- Phase 4 is renamed and split: the demo data script and phone checklist move to Phase 3b, rate limits move to pilot readiness, and the AI work waits.
- Two steps are added after Phase 3b: pilot readiness, and real tags.
- "What happens after Stage 0" changes its suggested order: pilot readiness and real tags come before the second-provider spec.
- Phase 3b gains the public card and loses reminders, which wait in their own row.
- The [Stage 0 spec](2026-11-26-stage-0-demo-design.md) carries both Phase 3b changes in its sections 2, 3, 6, 7, 8.7, 9, 11 and 13.
