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
