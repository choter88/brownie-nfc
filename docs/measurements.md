# Measurements

## Processor time on the deployed demo

- Date measured: 2026-11-26, about 21:42 to 21:48 local time
- Plan: Workers Free (limit 10 ms per request)
- Source: `wrangler tail` on `tap-demo`, 59 requests in total
- Any request stopped by Cloudflare: no. All 59 finished normally with no exceptions.

### `GET /1/:uid` with a validly signed link

This is the route a real tag will use.

- Seven samples, in ms: 3, 2, 16, 4, 2, 1, 2
  - Fresh taps: 3, 2, 16, 2
  - Repeats of an already used link (rejected as stale): 4, 2, 1
- Median: 2
- Highest: 16. That was the iPhone's first request after a pause, and other requests nearby show the same pattern (see below).

### `POST /sim/tags/:uid/tap`, the simulator's Tap button

This page derives the key, signs the link and draws the QR code.

- Twelve samples, in ms: 13, 25, 5, 16, 19, 12, 6, 4, 5, 12, 9, 5
- Median: 10.5
- Highest: 25
- Over 10 ms: 6 of 12

### What the numbers show

- Requests after a pause cost more than requests in quick succession. Five simulator taps in a row took 6, 4, 5, 5 and 12 ms, while single taps after a pause took 12 to 25 ms. Pages that do almost nothing (a missing icon, the setup status page) also showed 9 to 19 ms after a pause. This fits a one-time startup cost charged to the first request each fresh copy of the program handles.
- The tap route itself is light: a median of 2 ms.
- The simulator's Tap button is the heaviest request, mostly because it draws the QR code.
- Cloudflare allows occasional requests over the limit. A program that goes over consistently has requests stopped with error 1102.

### Decision

The plan's rule is to stay on the free plan if the median is under 5 ms and no request went over the limit. The tap route's median meets the rule, but some requests went over, and the simulator's median is above the limit. So the decision goes to the founder.

- Decision: pending the founder

## Phones

| Phone | System version | Browser that opened | First scan | Second scan |
|---|---|---|---|---|
| iPhone 15 Pro Max | Not recorded | Safari (inferred: only Safari asks for the icon files seen in the log) | Verified | Not verified. Three repeat scans of the same code, all rejected as stale |
| Android | Not tested yet | | | |

## Computer check

- The first open of a tap link showed "Verified tap. Counter 1."
- Going back and opening the link again showed "Verified tap. Counter 2." The log shows the browser sent the simulator's Tap form a second time on Back, which made a new, valid tap. The simulator page is marked not to be stored, so the browser could not show its saved copy and resubmitted the form. The server behaved correctly. The check in plan Task 10 Step 7 assumed Back would show the same link.
- Replay rejection was confirmed on the iPhone instead: the same code scanned again was refused each time.

### After the simulator fix (commit 1cfe04d)

The Tap button now records one read and redirects to a page for that link, so Back no longer resubmits it. Rechecked the same evening on a computer, with the recorder running:

- One press of Tap, then its link page.
- First open: accepted, "Verified tap. Counter 1."
- Back returned to the link page without a new tap.
- Second open: refused by the server as stale. The page still showed "Verified tap. Counter 1." because the browser keeps the pass from the first tap for 30 minutes, as spec section 5.7 intends. The counter staying at 1 is the sign the repeat was refused.

The QR drawing now happens on the link page: 12 and 15 ms of processor time in this check.

### Open question for Phase 2

On the iPhone, the second scan of a camera QR code showed "Not verified", so that browser did not have the pass from the first scan. On a computer, the pass was kept. Phase 2 relies on the pass surviving sign-in after a tap, so check whether links opened from the iPhone camera, and later from a real NFC tap, keep the same browser storage between opens.

## Phase 2 on the deployed demo

- Date measured: 2026-11-27, about 07:50 to 08:05 UTC
- Deployed version: `f896dbcd-ac95-4b8c-8ef2-1c36e9df6353`
- Sources: the founder's iPhone run, the demo database afterwards, and `wrangler tail` during the second round

### iPhone

| Check | Result |
|---|---|
| iOS version | Not recorded |
| Offered to fill in the emailed code | Not recorded |
| Setup form after sign-in, without tapping again | Yes. The tap pass survived the first sign-in |
| Still signed in on a later camera scan | **Yes.** A second, fresh tap on the same tag opened the system page signed in, and the database holds one sign-in session in total |
| Unit photo taken and uploaded | Yes. Stored at 566,259 bytes, so the phone shrank the camera photo before upload |
| Dictation into the note box | Not recorded |
| Scan to Confirm, by stopwatch, in seconds | Not recorded |
| Tap to Confirm, from the database, in seconds | **44.4** for a visit after a fresh tap. 73.6 for the setup, including the first sign-in |

Notes:

- This answers the open question from Phase 1 below: links opened from the iPhone camera did keep the same browser storage between scans. The earlier "Not verified" on a second scan is not explained by this run.
- The first visit was logged on the setup's tap (109.6 seconds after it), so it is left out of the log time.
- The plan's step 7.7 expected "Not verified on site" after scanning the same QR code again. That was wrong: the server refuses the repeated link, but the browser still holds the valid pass from the fresh scan for 30 minutes, so the page still says "Verified on site". Phase 1 saw the same on a computer.
- **44.4 seconds is over the 30-second target.** It is a first attempt, with the code on a laptop screen and a typed note, and it includes the note-then-card step. Watch this before Phase 4 adds the AI step.

### Processor time on the new pages

From the second round. Every request finished normally, and none was stopped.

| Route | Samples, in ms | Median | Highest |
|---|---|---|---|
| `GET /1/:uid` | 13, 4 | 8.5 | 13 |
| `GET /s/:thingId` | 20, 24, 6, 8 | 14 | 24 |
| `GET /photo/:id` | 5, 5, 3 | 5 | 5 |
| `POST /s/:thingId/log/draft` | 6 | 6 | 6 |
| `POST /s/:thingId/logs` | 5 | 5 | 5 |
| `GET /setup/:uid`, `POST /setup/:uid`, `POST /photos`, `POST /signin/code` | Not captured: they ran in the first round, before recording started | | |

The system page went over the 10 ms free-plan limit twice, at 20 and 24 ms, on its first loads, then took 6 and 8 ms. That fits the startup cost seen in Phase 1. The plan decision stays with the founder. Re-measure before the first provider meeting (Phase 4), and look then at the date formatting on that page, which builds a new formatter for every entry.

## The homeowner side on the deployed demo

- Date measured: 2026-12-06. The homeowner side went live on 2026-12-04 as version `814e007f-d136-4070-b259-f2824e4f27fb`.
- Deployed version at the check: `456f17ba-6fee-4297-9e63-526b33b5b7ac`. It is the homeowner side with demo sign-in added on top.
- Plan: Workers Paid, chosen in the Air Concepts demo spec (decision 8). This settles the decision left pending above.
- The founder played the tech, the homeowner and the office on one iPhone and one laptop.

### Phones

| Check | Result |
|---|---|
| iOS version | 26.6.1 |
| Sign-in code from hello@mail.trybrownie.com: inbox or spam | Inbox. Three codes were sent and used during the check |
| Offered to fill in the emailed code | Not reported |
| Setup with the homeowner's email ended on the handoff page | The page was not reported. The database shows the setup and an emailed invite made in the same second |
| Invite email: inbox or spam, and the logo or name | Inbox. The logo was not reported |
| Claimed after signing in, with two presses | Claimed 2 minutes 20 seconds after the setup, by the database. The presses were not reported |
| Owner's page: logo or name, Call, Request service, history | Request service worked: the request joined the history 31 seconds after the claim. The rest was not reported |
| Service request reached the office, and Reply went to the homeowner | It arrived. Reply was not reported. A test covers the reply-to address |
| Office page: the warranty registration and the claimed home | Not reported |
| Public card showed nothing private | Yes, in a fresh private window. Fetched again from the command line as a stranger: no serial number on the page |
| The old workers.dev address still loads | Yes |
| Dictation into the note box | Not tried |
| Scan to Confirm for a visit, by stopwatch, in seconds | Not tried |
| Tap to Confirm, from the database, in seconds | No visit was logged in this check. The last measured value stays 44.4, from 2026-11-27 |
| Android, if checked | Not checked. One Android check is part of the demo's plan 2 |

Notes:

- The timed visit and dictation move to the rehearsal in the demo's plan 2. That plan turns the visit log into one screen, so timing today's two-step log would measure a screen that is about to be replaced.
- The first attempt at this check, on 2026-12-05, stopped at a dead end: a signed-in person who is not a shop member tapped a blank tag and read only "This tag is not set up yet.", with no word on who they were signed in as. The demo sign-in plan fixed that page and added one-press sign-in for the demo's three people. Both were live at this check.
- The home was claimed by the person demo sign-in uses as the Homeowner, signed in by emailed code. That person now owns one test home with one furnace. The reset command in plan 2 replaces it.
- Within minutes of `demo.trybrownie.com` going live on 2026-12-04, automated scanners asked it for files such as `/.env` and `/backup.sql`. Every one got "Page not found".

### Processor time

Only pages a stranger can open were recorded. The recording started after the founder had finished, and the signed-in pages need a signed-in person. The rest are taken at the rehearsal in plan 2, with the recording running from the start. On Workers Paid none of these numbers is near a limit.

| Route | Samples, in ms | Median | Highest |
|---|---|---|---|
| `GET /s/:thingId`, as the owner | Not captured | | |
| `GET /s/:thingId`, the public card | 16, 10, 13, 4, 1, 10 | 10 | 16 |
| `GET /home` | Not captured | | |
| `GET /provider` | Not captured | | |
| `POST /setup/:uid`, with the invite email | Not captured | | |
| `GET /handoff/:token` | Not captured | | |
| `POST /claim/:token` | Not captured | | |
| `POST /s/:thingId/request` | Not captured | | |
| `GET /`, signed out | 0, 1, 1 | 1 | 1 |
| `GET /signin`, signed out | 14, 1, 14 | 14 | 14 |

On 2026-12-04 the front page was also sampled 37 times, mostly by automated scanners: median 8 ms, highest 36 ms.
