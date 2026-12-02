# Pilot MVP: the tag flow

- Date: 2026-12-02
- Status: Draft, awaiting founder review
- Sources: the founder's proposed flow and the project conversation of 2026-12-02, [the brief](brief.md), [the Stage 0 design](superpowers/specs/2026-11-26-stage-0-demo-design.md)
- Purpose: one page that says what the pilot product does, what is already built, and what is new. The Stage 0 design stays the detailed source for everything it covers.

## The idea in one paragraph

Every tag opens one link. What the link shows depends on who is signed in. A tech sees a fast work screen. The homeowner sees "What can we help with?" Anyone else sees a small card with the provider's name. The homeowner owns the history and chooses which shop is their provider of record. Shops win and keep that spot by doing good work and sending timely reminders, not by holding the customer hostage.

## The flow

| Who taps | Tag state | What happens | Time budget | Status |
|---|---|---|---|---|
| Tech | New | Photo of the data plate. AI reads make, model, serial and year made, and the tech corrects anything wrong. Photo of the unit. Homeowner's mobile number. Confirm. The homeowner gets an invite | Under 60 seconds | Setup built in Phase 2. Label reader in Phase 4. Phone number and text invite are **new** |
| Tech | Set up | Log today's service: talk or type a note, optional photo, confirm a card. The system's past visits are shown automatically, anonymized (Provider A, Provider B), with no request to the homeowner | Under 30 seconds | Logging built in Phase 2. Anonymized history for other shops is **new** (was planned after Stage 0) |
| Homeowner | Set up | "What can we help with?" with two buttons: **Call** and **Schedule a visit**. Below them, the system's history and when it is next due | One tap to act | Request service and next due in Phase 3. Call button and booking link are **new** |
| Anyone else | Set up | "Maintained with [app] by [provider]" and sign in | | Planned in Stage 0 |

**Call** dials the provider of record during business hours. Outside them it shows the shop's after-hours number if it has one, or says plainly: "[Shop] is closed. They open at 7 AM." with a button to leave a request. It never dials a number that nobody will answer.

**Schedule a visit** opens the shop's own online booking page if it has one (Jobber and Housecall Pro both offer one). If not, it opens the short request form already planned in Phase 3, which emails the shop.

## Reminders: the feature shops pay for

After each visit, the next due date is worked out from the kind of system (12 months to start). When it comes due, the homeowner gets a reminder from their provider of record with a one-tap link to book. One reminder per cycle, and one tap stops them.

Stage 0 sends reminders when the shop presses a button. The MVP sends them **automatically**. This is the main new build after Stage 0.

## Provider of record

- The shop that places the tag is the default provider of record.
- Only the homeowner can change it, from their own account, in one tap. A tech cannot swap or replace a tag to take over.
- Any shop can log a visit on any tagged system, free.
- The shop that is replaced gets a notice that does not say who replaced it.

This matches the brief. It is new code, planned for the first spec after Stage 0.

## Where this changes earlier decisions

Each of these is explicit because it changes the brief or the Stage 0 design.

1. **Text messages instead of email for invites and reminders.** The brief put SMS off because US carriers require business registration (A2P 10DLC) before an app can text people, which takes weeks and adds monthly fees. Texting also needs the homeowner's recorded consent before any reminder. Stage 0's handoff QR code and email invite keep working, so nothing built breaks. See open question 1.
2. **Phone number replaces "pick the home".** Today the tech picks a home from a list or adds one with an optional label, and homeowners sign in by email. If a phone number becomes the home's identity, homeowners need to sign in by text code too. Existing email sign-in stays.
3. **Setup gets a 60-second target, logging keeps 30.** The brief's 30 seconds was for logging a visit. Setup happens once per system, so it gets more time. The first measured log took 44 seconds.
4. **Tags are free.** The brief sold tags at cost plus 30%. Under this spec tags are free to shops, and the software is what is paid for. The founding-shop offer already gives free tags.

None of these touch tag links, keys or stored records, so no existing tag or record breaks.

## Not in the MVP

- **"Help me troubleshoot."** Hard to do well, and wrong advice on a gas furnace or a water heater's relief valve lands on us and the shop. Stage 0's short "Not working?" quick checks (thermostat, switch, breaker, filter) stay, reviewed by a pilot shop. A fuller troubleshooter can come later, using only steps a shop has approved.
- Insurance claims.
- Equipment other than heating, cooling and water heaters (furnace, air conditioner, heat pump, boiler, water heater).
- Showing the homeowner which other systems their techs could add. Worth testing later.
- Billing. Pricing is open (question 4).

## Open questions

1. **SMS or email first?** Recommended: start the pilot on email and the handoff QR, which already work, and register for SMS in parallel. Switch once registration clears. Texting is better for homeowners, but it should not block the pilot.
2. **Reminder intervals.** 12 months for every kind is a starting guess. Ask the first pilot shops.
3. **Will shops sign up if the homeowner can leave easily?** This is the biggest risk in the model. Ask it directly in every pilot call.
4. **Pricing.** Tags are free. What does a shop pay for the software: per home with an active owner, per reminder that becomes a booked job, or a flat monthly fee? The brief's $1 per home per month and the later proposal to charge only for claimed homes are both still on the table.
