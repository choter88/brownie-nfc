# Air Concepts demo: design spec

- Date: 2026-12-04
- Status: Approved by the founder on 2026-12-04, with all 12 recommendations in section 15 accepted as written. Nothing here is built yet.
- Amended: 2026-12-05, section 17 added (the "Where this goes" sheet), approved by the founder the same day.
- Amended: 2026-12-05, section 18 added (one phone, one laptop, and demo sign-in), approved by the founder the same day. It changes sections 1, 2, 4, 9, 11 and 14 as its last table says.
- Builds on: [install handoff MVP spec](2026-11-28-install-handoff-mvp-design.md), [Stage 0 demo design](2026-11-26-stage-0-demo-design.md), [roadmap](../plans/2026-11-26-stage-0-roadmap.md)
- Sources: the founder's request of 2026-12-04 and four answers given the same day: the meeting is 1 to 2 weeks out, no NFC hardware is in hand, the label reader is wanted and built last, and the domain in hand is trybrownie.com
- Audience: the founder. A step-by-step plan follows this spec, and you approve it before any code is written.

## 1. Purpose

One in-person meeting with Air Concepts Air Conditioning and Heating: the operations manager and the majority owner. They judge two things: does this look trustworthy, and does it save their techs time.

The demo runs on two real phones tapping physical tags. It must have no dead ends, no errors and no screen that looks unfinished. Section 18 changes this to one phone and a laptop.

## 2. What they will see

Three beats, about four minutes in total.

| Beat | Who | What happens | Target |
|---|---|---|---|
| 1. New tag | Tech phone | Tap a blank tag. Photograph the data plate, and the make, model, serial and year fill in. Photograph the unit. Type the homeowner's email. Confirm | Under 60 seconds |
| 2. Service visit | Tech phone | Tap a tag that is already set up. Dictate or type a note. Save | Under 30 seconds |
| 3. Homeowner | Second phone | Tap the tag from beat 2. See the Air Concepts logo, the unit, its service history, when it is next due, and two large buttons: Call and Request service | Page usable in about 1 second on a normal connection |

Optional fourth beat for the operations manager: the office page, with the list of tune-ups and warranty registrations due in the next 60 days.

## 3. Where this differs from what you asked and from the approved specs

Each row is a challenge for you to accept or reject. Section 15 lists them as decisions.

| You asked, or the specs say | This spec does | Reason |
|---|---|---|
| A real NFC tag | Plain NFC stickers, with the server standing in for the secure chip (section 6) | Secure chips are the last step of the MVP spec, need hardware that is unordered and a setup tool that is unverified. The audience cannot tell the difference, and a failed chip setup could sink the demo |
| The MVP spec leaves AI out (decision 1) | The label reader is built, last. Note-to-card stays out | Your decision of 2026-12-04. The MVP spec allowed for this "if a provider meeting shows the demo needs it" |
| The data plate fills in the install date | It fills in the year made. The install date is the setup day, when "This is a new install" is ticked | A data plate does not carry an install date |
| The homeowner taps and sees the service history | Only the signed-in owner sees history. Anyone else sees the public card, which has no history | The approved access rules. The homeowner phone is signed in before the meeting, so the tap shows everything |
| "Schedule service" button | "Request service" | It sends an email to the shop. It does not book a slot, and an operations manager will ask whether "Schedule" reaches their dispatch system |
| No logo in the specs | The shop's logo on everything a homeowner sees | Small, and it is what makes the card theirs |
| Handoff is its own page after setup | The setup form also has an optional "Homeowner's email" box. The handoff page stays, with the QR code | One less page inside the 60 seconds |
| A visit log is two screens: note, then card | One screen: note, optional photo, Save | Without note-to-card AI the card screen only repeats the note. Your one measured log took 44 seconds |
| The demo stays on Cloudflare's free plan (MVP decision 5) | The paid plan, $5, for the month of the meeting | The system page has gone over the free limit on first loads, and the label reader will use more. Going over shows an error page |
| The name's domain is brownietag.com | The demo runs at demo.trybrownie.com | It is the domain you own. See section 10 |

## 4. What gets built, in order

Each step ends with something you can see on the deployed demo. Estimates are mine, from the pace of Phases 1 to 3a.

| # | Step | What you see when it is done | Estimate |
|---|---|---|---|
| 1 | Finish Phase 3a: Task 7 of its plan. Deploy, iPhone check, merge | Next due, warranty and quick checks on the live demo | Half a day |
| 2 | The homeowner side (Phase 3b as specified), with the logo, the Call button and the email box on setup | A homeowner claims a home and sees their card. A stranger sees the public card | 2 days |
| 3 | Look and feel | Every screen in the three beats looks finished | 1 day |
| 4 | Demo data, the reset command, stickers and QR labels | Tapping a physical sticker opens a believable Air Concepts record | 1 day |
| 5 | Weak signal handling and speed | A dropped connection shows "try again", never a browser error page | Half a day |
| 6 | The label reader | A data plate photo fills in the setup card | 1 day |
| 7 | Rehearsal on both phones, measurements, the night-before checklist | Both targets in section 2 met three times in a row | 1 day, yours |

- **About 7 working days**, so a meeting one week out is tight and two weeks out is comfortable.
- **Freeze:** no code changes in the 48 hours before the meeting, except fixes for something the checklist catches.
- **If time runs short,** cut in this order: the label reader (the form still works by typing), then the office page.
- **Two plans, as in earlier phases.** The first covers steps 1 and 2. The second covers steps 3 to 7 and is written once the first is merged, so it is checked against pages that exist.

## 5. The homeowner side

Built as the Stage 0 spec describes in sections 7, 8.4 and 8.5: invite and claim, the homeowner's home page, Request service, the office page with its due list, and the public card. Reminders stay set aside. This spec adds only:

- **Logo.** A provider can have a logo file. It shows at the top of the public card, the homeowner's pages and the invite email. A provider without one shows its name as text. You supply the file. There is no upload screen.
- **Call.** The public card already has a tap-to-call link. The owner's card gets the same button, beside Request service. Both are full-width and at least 48 pixels tall.
- **Email on setup.** If the tech fills in "Homeowner's email", Confirm also sends the invite. The handoff page then says where it was sent, and still shows the QR code.
- **A tap lands the owner on the system,** with its history, not on a list of homes.

The first screen a homeowner sees leads with the shop's name and logo. Brownie appears once, small, at the bottom: "Maintained with Brownie".

## 6. Demo tags

**What you buy:** one pack of on-metal NFC stickers, NTAG213 or NTAG215. Ordinary NFC stickers do not read on a steel cabinet. About $10 to $15, unverified.

**How a sticker works in the demo:**

- Each sticker stands for one simulated tag that already exists in the registry.
- You write a link onto the sticker once, with a free phone app such as NFC Tools.
- That link is accepted as a tap only by the local and demo environments, and only for simulated tags. The server then does what the simulator's Tap button does today: it advances the simulated chip's counter and issues a tap pass.
- Everything after that is the real product's code: the same route, the same pass, the same pages.

**The QR backup:** a printed label for each sticker carries the same link. If NFC fails in the room, scanning the label does exactly what the tap does, including setting up a blank tag. The admin-only simulator page gets a "Print label" view: the QR code, "Tap or scan", and the shop's name.

**What this does not prove.** A plain sticker's link can be copied, so "Verified on site" in this demo is simulated. Pilot tags carry a secure chip that signs every tap, and that code is already built and tested against NXP's published values. Say so in the meeting. In the real product a QR scan is marked "Not verified on site".

**Phones:** an iPhone XS or later shows a banner that must be pressed, and does not read tags while the camera is open. Android needs NFC switched on.

**Three stickers survive every reset,** because their tag numbers are fixed in the demo data:

| Sticker | After a reset it is |
|---|---|
| A | Blank, for beat 1 |
| B | The furnace at the first home, for beats 2 and 3 |
| C | The air conditioner at the first home |

**For the table:** stick them on something metal, such as a small steel sheet, next to a printed photo of a data plate. If Air Concepts has a unit in the shop, use the real one.

## 7. The label reader

Built as the Stage 0 spec describes in sections 10.1, 10.2, 10.4 and 10.5. In short:

- One request to Claude with the label photo. It returns kind, manufacturer, model, serial and year made, and leaves a field empty in preference to guessing.
- It runs while the tech photographs the unit. The form never waits for it.
- Every field stays editable. After 12 seconds, or on any failure, the fields stay empty for typing. It never blocks Confirm.
- A daily cap limits spend.
- The model is a setting. The plan includes timing two models on photos of your own data plates, and you choose.
- Label photos go to Anthropic. Unit photos and email addresses do not.

Not built: note-to-card, and any question answering.

## 8. Look and feel

- **One stylesheet.** No framework and no downloaded fonts. Each phone's own system font loads instantly and looks native.
- **One light theme,** so the shop's logo always sits on white.
- **Consistent parts:** one spacing scale, cards for systems and history entries, one style for the main button on each screen, small coloured labels for "Verified on site" and "Due".
- **Every screen in the three beats is restyled,** including sign-in, the error pages and "This tag is not active".
- **No developer wording.** The simulator stays behind the admin token and is never shown.
- **You approve a mockup first.** The plan's first design task shows the homeowner card and both tech screens as pictures before any page is changed.
- **Speed:** the stylesheet, script, logo and photos are kept by the phone between pages. Today nothing is.
- **Search engines are told not to list the demo,** because it shows a real company's name beside sample data.

## 9. Demo data and reset

There is no new "demo mode". The existing demo environment is the demo, and it gets realistic data plus one command to restore it.

**The command:** `npm run demo:reset -- demo` (or `local`). It refuses any other target.

**What it loads:**

| Item | Content |
|---|---|
| Shop | Air Concepts Air Conditioning and Heating, with its phone number and logo |
| People | A tech and an office member on your addresses, and one homeowner on a second address of yours |
| Home 1, claimed | A furnace and an air conditioner, each with about four years of history: install, warranty registered, yearly tune-ups, one repair. One of them falls due inside the next 60 days |
| Home 2, not claimed | A heat pump installed three weeks ago, warranty registration still due |
| Home 3, not claimed | A water heater with a tune-up that is overdue |
| Tags | Stickers A, B and C as in section 6 |

- **Dates are counted back from the day you run it,** so the data never looks stale.
- **Phones stay signed in across a reset.**
- **It needs photos from you:** one of each unit and one of each data plate, from your own equipment or any real units. They are stored with the project and loaded by the command.
- **It takes about a minute** and can be run as often as you like.

## 10. Address and email

- **The demo moves to `https://demo.trybrownie.com`.** trybrownie.com is already on Cloudflare, so this is a setting, not a transfer. The old workers.dev address keeps working.
- **Email is sent from `mail.trybrownie.com`** once you verify it with Resend. That adds records under `mail.` only. Your Google mail on trybrownie.com is not touched.
- **After that, invites and sign-in codes reach any address,** so typing the owner's own email in the meeting works.
- **Open, not for this demo:** the MVP spec's permanent tag address is `https://brownietag.com/1/{UID}` (its decision 3). If trybrownie.com is the domain you keep, that decision must be made again before the first real chip is written.

## 11. Weak signal and reliability

There is no offline mode. Both approved specs leave the offline queue out, and this spec does not add it. What changes:

- **A dropped connection never shows the browser's error page.** Forms send in the background. On failure the page stays, with what was typed, and says "No connection. Nothing was lost. Try again."
- **Pressing Confirm or Save twice is safe.** This is already true for setup and for visits.
- **A failed photo upload keeps the rest of the form.** Already true.
- **Pages stay small,** and static files are kept by the phone (section 8).
- **The paid Cloudflare plan** removes the processor limit as a way to fail.

With no signal at all, nothing loads. The answer to that is preparation, in the checklist: check signal in their room on arrival, carry a hotspot on a different carrier, and keep a screen recording of all three beats on the phone as the last resort.

**Both phones are rehearsed:** your iPhone in Safari, and an Android phone in Chrome.

## 12. Backward compatibility

- **No real tag exists, so no shipped link can break.** The link format, the key scheme and the tap check are not changed.
- **The old address keeps working.** Links made on workers.dev still open.
- **Sign-in is per address.** Each phone signs in once more on demo.trybrownie.com.
- **Database changes only add:** the tables Phase 3b already specifies, and one column for a provider's logo.
- **The sticker link is refused outside local and demo.** A production site would treat it as an ordinary scan with no tap pass.
- **The reset deletes every record in the demo database.** This is the one action that removes saved records, including the tag you set up on 2026-11-27. It happens only when you run the command. Before the first run, the plan notes a restore point.

## 13. Not built

Note-to-card AI, reminders, SMS, billing, any troubleshooting assistant, the offline queue, a second provider, provider signup, secure chips, the production site, editing details after setup, and the privacy page.

The quick checks under "Not working?" stay. They are a fixed list approved on 2026-11-26, not an assistant. See decision 10.

## 14. Costs and your part

| Item | Cost |
|---|---|
| On-metal NFC stickers | About $10 to $15, unverified |
| Claude API credit | About $5 |
| Cloudflare paid plan, one month | $5 |
| Domain | $0, already owned |
| QR labels | $0, printed on paper |

About $20 to $25 in total. Check each price before paying.

**What only you can do:**

- Order the stickers now. Everything else can start while they ship.
- Send the Air Concepts logo file and the phone number for the Call button.
- Photograph four units and their data plates.
- Verify `mail.trybrownie.com` in Resend and add `demo.trybrownie.com` in Cloudflare. The plan gives the steps.
- Create a Claude API account, add credit and set the key with one command.
- Borrow the Android phone for rehearsal and for the meeting.
- Say yes to each deploy and each database change at the time, as before.

## 15. Decisions

| # | Decision | Recommendation |
|---|---|---|
| 1 | Plain NFC stickers with the server standing in for the secure chip. No secure chips in this demo | Yes |
| 2 | Show "Verified on site" on sticker taps, and say aloud that pilot tags use a secure chip. The alternative is to hide the marker in the demo | Yes, show it. Proof that a tech was at the unit matters to an operations manager |
| 3 | The visit log becomes one screen until note-to-card AI exists | Yes |
| 4 | An optional "Homeowner's email" box on the setup form | Yes |
| 5 | The shop's logo, which is outside the MVP spec | Yes |
| 6 | The button reads "Request service", not "Schedule service" | Yes |
| 7 | History stays private. The homeowner phone is signed in before the meeting | Yes |
| 8 | Cloudflare's paid plan for the month of the meeting | Yes |
| 9 | The demo at demo.trybrownie.com, with email from mail.trybrownie.com | Yes |
| 10 | Keep the quick checks visible to an HVAC owner. The wording was meant to be reviewed by a provider first | Yes, and ask them to react. It is the review the spec wanted, and their answer is worth more than hiding it |
| 11 | The cut order in section 4 if time runs short | Yes |
| 12 | Use Air Concepts' real name, logo and phone number beside sample homes | Yes, with search engines told not to list the demo. Ask your contact for the logo if you can |

## 16. Two things outside the software

- **This shop may not match the MVP spec's target.** The spec aims at owner-run shops without dispatch software. A company with an operations manager likely has it, so expect "does it talk to our system?" The honest answer today is no. Keep the pitch on what it adds: the record on the unit, and the customer's way back to them.
- **The MVP spec says to ask before showing.** Ask how they handle install handoff, warranty registration and tune-up renewals first. Their answers tell you which beat to lead with.

## 17. Added on 2026-12-05: the "Where this goes" sheet

Approved by the founder on 2026-12-05. It answers one wish: to show the range of where the product can go, without building any of it.

**What it is:** one printed page with four mock phone screens. Nothing on it works. It is not part of the app, and section 13 does not change.

| Mock screen | What it tells the shop |
|---|---|
| A text message to a homeowner: "Your furnace is due for a tune-up", with a reply that books it | Tune-ups get booked without a phone call |
| A tech's phone after a tap: likely causes for this model, and what fixed this unit last time | Less time finding the fault |
| An office list of systems more than 12 years old, with the homeowner beside each | Replacement leads from records they already have |
| A visit logged on the tag, appearing on the job in "your dispatch software" | No double entry |

**Rules:**

- **Every mock is marked "Not built yet".** No one should be able to mistake it for a working screen.
- **The heading is a question:** "Which of these would you want first?" Their answer shapes the pilot.
- **It stays outside the app.** One file stored with the project, not served by the demo site and not linked from any page. No button in the app points at something unbuilt.
- **Same look as the real screens.** It is drawn with the mockups in section 8 and approved with them.
- **No product is named for the dispatch software,** and no dates or prices are promised. If they ask when, the answer is "after the pilot, in the order you tell me".
- **Sample names only,** as in the demo data.
- **It comes out after the three beats,** never before.

**Cost and time:** $0, on plain paper. About two hours inside step 3 of section 4. If time runs short it is cut before anything in section 4's cut order.

**Proposed for plan 2, not yet approved.** You decide these when you approve that plan:

| Proposal | Now in this spec |
|---|---|
| About 20 more homes in the demo data, without photos, so the office list looks like a real book of business | Three homes (section 9) |
| The office page shown on a laptop, as a third device | Two phones, with the office page as an optional beat (section 2) |
| Weatherproof label sheets for the QR labels, about $15 | Plain paper, $0 (section 14) |

## 18. Added on 2026-12-05: one phone, one laptop, and demo sign-in

Approved by the founder on 2026-12-05. During the phone check the phone was signed in with an address that was not the tech's, and the page gave no hint. The founder's words: "we need a fool-proof, simple way to demonstrate during the demo. i don't want to get hung up on swapping accounts", and "assume i'll only have my phone and my laptop at the demo".

**The rule:** nothing is typed to sign in during the meeting, and no address has to be remembered.

**The meeting on two devices:**

| Step | Device | Signed in as | What happens |
|---|---|---|---|
| Beat 1 | Phone | Tech | Tap the blank sticker and set it up |
| Beat 2 | Phone | Tech | Tap the furnace sticker and log a visit |
| Switch | Phone | | Open the Demo controls tab and press Homeowner |
| Beat 3 | Phone | Homeowner | Tap the same furnace sticker. The card shows the history, with the visit just logged. Press Request service |
| Beat 4 | Laptop | Office | The request email arrives, and the office page shows the due list |

Optional: the owner taps the sticker with their own phone. With no account they see the public card.

**What gets built:**

- **Demo sign-in.** An admin page beside the simulator lists three people by role: Tech, Office and Homeowner. They are the three people the demo data creates (section 9), and no one else can be chosen. One press signs that browser in as that person. No address, no code and no email.
- **Demo controls on the phone.** The laptop's admin page shows a QR code. Scanning it once unlocks a small page on the phone with two large buttons, Tech and Homeowner. After a press, the page says in large type which role the phone has. The QR code works once and expires in five minutes.
- **No device signs another out.** Demo sign-in adds a session and leaves the others alone. Ordinary email sign-in keeps its rule of one device per person.
- **The role shows on every signed-in page,** in small print, such as "Tech, Air Concepts".
- **The dead end is fixed, in the real product too.** A signed-in person who is not a shop member and taps a blank tag is told who they are signed in as and that only a shop member can set up a tag. A link lets them sign in as someone else and returns them to the tag.
- **An unlocked device stays unlocked for seven days,** not 12 hours as today, so the night-before setup covers the meeting.

**What stays real:** email sign-in is unchanged for everyone else. If the owner's own email is typed during setup, they get the real invite, and the real code if they claim.

**Safety:**

- **Local and demo only,** like the simulator. A production site answers "not found", and a test proves it.
- **Behind the admin token.** Whoever holds it can act as the three demo people and no one else. That is one more reason the token is replaced the night before.
- **Seven days unlocked is a deliberate loosening,** on the demo site only.
- **No database change.** No tag link, key or saved record is affected.

**The night-before checklist gains, in this order:** replace the admin token, sign the three demo people out everywhere, unlock the laptop, scan the phone, then press each role once and read the role line. Replacing the token locks Demo controls on every device again and kills any code not yet used, so it comes first. It does not sign anyone out: a device already signed in as a demo person stays signed in, like any signed-in device. The sign-out step right after it closes that gap. (Corrected on 2026-12-06 after the security review. This line used to say that replacing the token alone locks every device.)

**Where this changes the spec above:**

| Section | It said | Now |
|---|---|---|
| 1 and 2 | Two real phones, with beat 3 on the second | One phone and a laptop, as in the table above |
| 4 | Look and feel is the first step of plan 2 | Demo sign-in is built first, with the reset command's three people, because the buttons point at them. About half a day, added to the total. Plan 2 sets the rest of the order |
| 9 | You sign each person in by email | The same three people, signed in by a button. Their record numbers are fixed, so devices stay signed in across a reset |
| 11 and 14 | An Android phone at the rehearsal and at the meeting | Borrowed for one 20-minute check before the meeting, and not a demo device. Without that check, only the owner's own tap is at risk |
| 15, decision 7 | The homeowner phone is signed in before the meeting | The one phone switches to Homeowner with one press |
