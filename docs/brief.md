# Project brief: tap-to-know home systems platform (working name TBD)

This is the founder's original brief, saved as written on 2026-11-26. It is the source for decisions that later specs build on. Where a spec differs from this brief, the spec says so and gives the reason.

## About me
I'm a first-time solo founder with a mechanical engineering degree and 10 years in RF and electrical engineering. I write Python scripts and have some Swift, Electron/JavaScript, SQLite and REST experience, but I'm new to software development and git. Explain git steps in plain language the first time you use them. I want objective critique and contrarian takes, not agreement.

My principles: delight the user, simplify for users even at the cost of internal complexity, and fairness first. Prefer the simplest, most elegant architecture I can maintain alone. Always consider backward compatibility, and tell me explicitly when a change could break it. Never use em dashes in any user-facing copy.

I'm self-funding, so keep spending minimal. Hardware purchases should wait until software proves them necessary.

## What we're building
A universal engine where an NFC tag (with a QR fallback) on a physical thing opens that thing's record, and people define what a tap does by talking to it. The engine should be general enough to support many use cases later through "packs," but we launch with one.

Launch channel: home service providers (HVAC first, probably) put tags on the systems they service, free to the homeowner. Homeowners get a maintained record of every system without doing any work, plus a one-tap way to request service. Each visit gets logged by the provider. When a different provider later services the home, they find tags already in place, log their visit, and join the platform. That loop is the core growth bet.

## Decisions already made
Treat these as requirements. If you see a strong reason to challenge one, say why before working around it.

Product and UX
- v1 is a web app people can install to their home screen. No native app in v1. An optional iOS companion app may come later; everything must keep working without it.
- Chat-first interface. Three ways in: tap a tag, the main chat, or the camera. Chat in, cards out. Nothing saves until the user confirms it in plain words. Photos do the setup work (a photo of an equipment label fills in model, manual and maintenance schedule).
- Tapping a tag opens a chat about that one thing.
- A tech must be able to log a visit in under 30 seconds: tap, talk, snap a photo.

Data and behavior (starting point, challenge if needed)
- Core concepts: things, places, logs, rules, people, plus kinds (a definition for each type of thing), access grants (scoped, revocable access to specific things) and packs (bundles for a use case).
- AI turns conversation into rules and kinds as structured data validated against a schema. AI never generates executable code.
- Logs are append-only. Corrections are new entries.
- Version rules and kinds from day one. Existing tags must never break.

Provider and homeowner rules
- The homeowner owns their record and their tag rules. Providers can suggest changes; only the homeowner approves.
- Each system's "Request service" button goes to the provider the homeowner chooses. Default is the provider who placed the tag. Only the homeowner can swap it, from their own account. The button can never be bought.
- Any provider can log a visit, free, whether or not they hold the button.
- Service history is anonymized for everyone except the homeowner (shown as Provider A, Provider B). AI strips names, phone numbers and visible logos from notes and photos, best effort. Prices and invoices are never shown to other providers.
- A stranger tapping a tag sees a minimal card: "Maintained with [app] by [current provider]," sign in, report a problem, and message the owner through a relay. The current provider's name may appear on the sticker.
- When a provider is replaced, they get a free notice that doesn't say who replaced them.
- Paid retention add-on for providers: aggregated exit reasons, one win-back message per lost system only if the homeowner said yes when swapping (ask, default no), and a retention dashboard. Never unsolicited outreach, never reveal the new provider, never target homes a provider didn't serve.

Security
- A tag is a pointer, never a key. What a tap can do depends on who's tapping, decided on the server.
- Anonymous taps can only do harmless things. Rate-limit everything.
- A tap never leads straight to a payment or password screen.
- Cards show a photo of the actual equipment so a fake sticker is easy to spot.
- Secure NFC tags (NXP NTAG 424 DNA with secure unique messages, "SUN") are required for trusted actions like verified visit logs. The QR code on the same sticker is a read-only fallback. Tags are locked after encoding.
- No physical security actions (locks, garage doors, alarms).

Tags and key management
- One tag for everything: secure (NTAG 424 DNA), on-metal, outdoor-rated, with a QR code printed on it.
- Every tag gets its own key, derived from one master key. Each tag's link carries the tag's ID in plain form (UID mirroring) so the server can derive the right key and verify the code. This scheme must work identically for simulated tags, tags I configure by hand, and tags configured at the factory later. Only who configures the chip changes, never the server's verification.
- The tag link format is permanent once tags ship, and it must carry the secure tag parameters.
- The master key must not live on a laptop once we're past local prototyping; plan for a managed key service.
- Reference material: NXP application note AN12196 (NTAG 424 DNA features and hints). Open-source references exist (for example the Python library pylibsdm, a 2023 pre-release, and the Rust crate ntag424); treat them as references, not dependencies, unless you vet them.

Prototyping path (stage by stage, cheapest first)
- Stage 0, about $0: build and demo the product with simulated tags. Software generates SUN-format links with test keys, and the server verifies them exactly as it will verify real tags. Paper QR codes for testing flows. No hardware needed.
- Stage 1, about $80 to $100: one Identiv uTrust 3700 F USB encoder plus 10 secure on-metal tags. A small Python tool (pyscard over PC/SC) configures real tags with the same key scheme. I test them on real equipment in my own home with my iPhone and a borrowed Android phone. I have an RF background and will run read-range and durability tests.
- Stage 2, pilot: about 40 to 100 tags, same encoder and script, batch configured.
- Stage 3, scale: NXP factory provisioning with our keys and domain, and a label maker producing finished printed tags. No equipment purchase on our side.

Pricing
- Homeowners: free forever for their record, service requests, reminders, swapping providers and full export.
- Providers: first 25 homes free, then $1 per home per month for homes where they hold the button, $0.50 above 500 homes. Unlimited techs. Logging visits is always free.
- Retention add-on: $25 a month flat.
- Tags, same price for homeowners and providers, at about cost plus 30%: 6 for $24, 50 for $190, 250 for $900, shipping at cost. Free replacement of failed tags within 2 years. Publish the pricing rule, and pass cost drops through.
- Never: sell the button, charge per lead, charge per seat, charge homeowners for their own data, or charge a provider to log a visit.

v1 scope limits
- Notifications by email and web push. SMS later (US carrier registration needed).
- Not in v1: the iOS app, field service software integrations (Jobber, Housecall Pro, ServiceTitan; these must only ever speed things up, never be required), payments, SMS, smart home, and other packs.

Failure handling expectations
- Offline log queue for techs, re-linking a replacement tag, transferring a home's record when it's sold, the homeowner keeping everything if a provider leaves, export always available, and a public commitment to keep tag links working.

Pilot success measures and kill criteria
- Median tech log time under 30 seconds, 80% of visits logged, 50% or more of homeowners accepting invites, any second provider logging on an already-tagged home within 6 months, and most pilot providers still active after 90 days.
- If techs won't log visits, or no second provider logs on a tagged home within 6 months, stop and reassess before building more.

## Open items
- Which trade the pilot starts with (HVAC is the current favorite).
- A vendor quote for the standard outdoor, printed, secure on-metal tag, which affects all hardware pricing.
- Legal review of win-back messaging, consent and privacy.
- Product name.
- Stack, hosting and architecture: your call to propose.

## What I want from you first
1. Read this brief and ask me clarifying questions, one at a time, before designing anything.
2. Propose 2 to 3 architecture approaches for v1 with trade-offs and a recommendation. Favor what a solo, early-stage developer can build and maintain cheaply.
3. Once I approve, write a design spec into the repo, then an implementation plan broken into small, testable steps. The plan should get to a working Stage 0 demo with simulated tags before anything requires hardware.
4. Set up the repo with git and walk me through each step.

Don't write production code until I've approved both the spec and the plan.
