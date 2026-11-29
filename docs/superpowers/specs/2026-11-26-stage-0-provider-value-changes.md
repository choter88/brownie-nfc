# Proposed changes: provider value in the Stage 0 demo

- Date: 2026-11-26
- Status: Changes 1 to 6 approved by the founder on 2026-11-26 and folded into the spec. Still open: the pricing change and the reminder intervals (the starting values are in use until then). On 2026-11-28 the "Send reminder" button and stop link in change 1 were set aside. Next due and the due list stay. See the [install handoff MVP spec](2026-11-28-install-handoff-mvp-design.md).
- Changes: [Stage 0 demo design](2026-11-26-stage-0-demo-design.md)
- Sources: [market scan](../../market-scan.md) and the conversation of 2026-11-26

## Why

Spec section 1 says the demo must answer the provider's question "what do I get out of it?" Today the four scenes show a record and a request button. A branded vinyl sticker, which HVAC shops already buy for about $1.50 to $1.95, already reminds the homeowner who to call. Our tag costs about $3.60 to $4, so it has to deliver roughly $2 more value per unit than that sticker.

Each change below gives the provider something a sticker cannot, on day one, with only one provider on the platform.

## Summary

| # | Change | What the provider gets | Lands in | Size |
|---|---|---|---|---|
| 1 | Next service due, and a reminder the provider can send | Tune-ups sold for them | Phase 3 | Medium |
| 2 | A richer service request email | Calls they can prepare for | Phase 3 | Small |
| 3 | New install and warranty registration | Install handoff done, proof of registration | Phase 3, one checkbox on Phase 2's setup page | Small |
| 4 | Filter size and quick checks | A homeowner who is pleased, fewer nuisance calls | Phase 3, through a new kinds version | Small |
| 5 | Gift wording on the handoff and invite | More homeowners claim the record | Phase 3 | Tiny |
| 6 | The answer to the competitor objection | A pitch that holds up | Spec text only | Tiny |

If only two are approved, take 1 and 3. They carry the money and the admin pain. The rest are cheap polish.

## 1. Next service due, and a reminder the provider can send

**Spec today:** reminders are out of scope (section 2.2).

**Proposed:**

- Kinds version 2 adds `service_every_months` to each definition. Starting values: 12 for furnace, air conditioner, heat pump, water heater and boiler, and none for "other". To confirm with a pilot provider.
- Next due date = the latest visit, or setup if there is no visit, plus the interval. Shown on the homeowner's card and the system page: "Next tune-up due: October 2027".
- The provider page gets a "Due in the next 60 days" list.
- Each claimed home on that list has a "Send reminder" button. It sends one email to the homeowner: "Your furnace tune-up is due. Request service from [provider]." with a link to the system and its "Request service" button.
- Sending writes a `reminder_sent` log entry. That entry is the record that a reminder went out, and it stops a second one in the same cycle (no reminder if one was sent after the latest visit).
- Every reminder has a one-click "Stop these reminders" link that works without signing in. US commercial email rules (CAN-SPAM) expect opting out from a single page with no sign-in. Stored as `places.reminders_off_at`. The token mechanism is for the Phase 3 plan to choose.

**Why manual, not scheduled:** a demo cannot wait a year for a due date, and a button lets the provider see exactly what goes out. Automatic sending stays in the later reminders spec.

**Fairness check:** reminders go only to homes whose owner claimed the record, only for the provider that owner keeps on the button, and the owner can stop them with one click. This is not outreach to anyone else's customer.

**Not built:** automatic sending, text messages, intervals set by the provider.

## 2. A service request the tech can prepare for

**Spec today (8.5, step 3):** the email carries the system's details, the home's label, the message and the shared contact details.

**Proposed:** also include the system's age (from year made), the date and summary of the last visit, the next due date, and a link to the system page, which shows the unit photo. Text and one link only, no attachments.

## 3. New install and warranty registration

**Spec today:** setup records kind, manufacturer, model, serial and year made.

**Proposed:**

- Setup gets one checkbox: "This is a new install". It is stored in the setup log's card as `new_install: true`. The install date is the setup date. No new table.
- For a new install, the system page shows the provider "Warranty registration due by [setup date + 60 days]" and a "Mark registered" button. That writes a `warranty_registered` log entry. The `logs` table already accepts any type, so no migration is needed.
- Registrations due also appear in the provider's "Due in the next 60 days" list from change 1.
- The homeowner's card shows "Installed by [provider] on [date]" and then either "Warranty registered on [date]" or "Warranty registration due by [date]".
- Wording: "Most manufacturers need registration within 60 days for the full warranty." It does not claim this for every brand, because terms differ and California and Quebec law do not allow registration requirements.

**Contrarian note:** showing the homeowner "registration due" can embarrass a provider who forgets. Keep it. It is the homeowner's warranty, and the visible deadline is what makes "Mark registered" worth pressing.

**Not built:** registering with the manufacturer, links to manufacturer sites, reminder emails before day 60.

## 4. Filter size and quick checks

**Proposed:**

- Kinds version 2 adds a "Filter size" field to furnace, air conditioner and heat pump. Setup already keeps only the fields of the chosen kind.
- Kinds version 2 adds `quick_checks` to each definition: three or four safe checks shown on the homeowner's card under "Not working?", above "Request service". Furnace example: thermostat set to Heat with working batteries, furnace power switch on, breaker not tripped, filter not clogged. Nothing that involves opening panels, gas or wiring. A pilot provider reviews the wording before it is shown.
- Systems set up under version 1 keep version 1. This is what versioned kinds exist for.

**Known wrinkle:** Phase 2's setup form shows every kind's fields at once, so "Filter size" would also appear when "Water heater" is chosen. It is dropped on save. Acceptable for the demo, or the Phase 3 plan can show fields per kind.

**Contrarian note:** quick checks remove some billable calls. They are pitched as fewer unbillable callbacks in peak season. Let pilot providers judge.

## 5. Gift wording

The handoff page and the invite email say:

> We put a smart tag on your furnace. Tap it any time to see its history, warranty and when it's due. It's yours, free, even if you ever switch companies.

The kind name fills in. Final wording to be confirmed with the founder.

**Contrarian note:** "even if you ever switch companies" is the line that makes this a gift instead of an ad, and the line providers will flinch at. Keep it, and answer the flinch with change 6.

## 6. The competitor objection

**Spec today (section 17):** "The pitch needs a reason this is still a good deal."

**Proposed replacement:** the provider that placed the tag holds the service button until the homeowner chooses otherwise. Reminders and service requests go to that provider. A paper sticker gets covered by the next company's sticker. This relationship does not. The record also protects the provider: it shows what they did and did not do, which a sticker on someone else's install cannot.

## Proposed change to the brief, outside Stage 0

**Pricing:** charge $1 per home per month only for homes whose owner has claimed the record, not every home where the provider holds the button.

Why: under the brief's rule, a shop that tags 2,000 homes pays $1,250 a month, more than Housecall Pro's top plan at about $299 to $329. Charging only for claimed homes makes handing out tags risk-free and ties the price to an active relationship. Billing is not in Stage 0, but pricing will come up in the first provider meeting, so it needs a decision before then. Nothing has launched, so nothing breaks.

**Pilot targeting, for the pitch notes:** start with installs and maintenance plan sign-ups, where a $4 tag is small against the job. Jobber shops first, then Housecall Pro, and ServiceTitan shops only after an integration.

## Effect on the spec and the plans

- **Section 2.2:** "Reminders, rules and packs" becomes "Automatic reminders, rules and packs".
- **Section 6:** log types add `warranty_registered` and `reminder_sent`. `places` adds `reminders_off_at`. Kinds version 2 is seeded.
- **Section 8:** setup (8.2) gets the new install checkbox. Claim and view (8.4) shows next due, install and warranty lines, and quick checks. Request service (8.5) gets the richer email. A new flow covers sending a reminder.
- **Section 9:** new routes for "Mark registered", "Send reminder" and the stop link.
- **Section 13:** tests for the next due calculation, one reminder per cycle, the stop link, and both warranty states.
- **Section 17:** the competitor objection is replaced as above.
- **Phase 2:** its code is finished on its own branch and not yet merged. Only change 3's checkbox and the new kinds version touch it, as an additive migration. Make these after Phase 2 merges, not on its branch.
- **Phase 3:** its plan is not written yet, so it can include all of this from the start.
- **Backward compatibility:** the Stage 0 database is disposable, and kinds version 2 sits beside version 1, so nothing existing changes.

## Decisions needed

1. Which of changes 1 to 6 to approve. **Decided 2026-11-26: all six.**
2. The reminder interval per kind, or whether to ask a pilot provider first. Open.
3. The pricing change to claimed homes only. Open.
4. Whether the homeowner sees "warranty registration due". **Decided 2026-11-26: yes, as part of change 3.**
