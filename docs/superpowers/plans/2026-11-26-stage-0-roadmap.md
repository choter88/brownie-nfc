# Stage 0 roadmap

- Date: 2026-11-26
- Spec: [Stage 0 demo design](../specs/2026-11-26-stage-0-demo-design.md)
- Audience: the founder. This is the plain-language map. The step-by-step plans it points to are written for whoever does the coding.

## How the work is split

The road to the Stage 0 demo has four phases. Each ends with something you can see working, and each is small enough to review.

Only Phase 1 has a detailed, step-by-step plan today. Each later phase gets its detailed plan when the phase before it is finished, and you approve each one before any of its code is written.

The reason is accuracy. A detailed plan contains the actual code. Code for Phase 3 depends on files that Phase 1 and Phase 2 create, so writing it now would mean guessing at things that do not exist yet. Planning one phase ahead keeps every plan checked against real, working code.

## The phases

| Phase | What gets built | What you will see when it is done |
|---|---|---|
| 1. Tag identity | The project itself, tap verification, key derivation, the tag registry, tap passes, the simulator, and a first deployment | On the deployed demo you press "Tap" in the simulator, scan the QR with your phone, and the phone shows "Verified tap". Scanning the same code again shows it as not verified |
| 2. Accounts and records | Sign-in by email code, the demo provider and tech, the access rules, the system page, tag setup and visit logging with typed fields and photos | A tech can set up a tag and log a visit end to end, typing the details by hand |
| 3. Homeowner side | The handoff QR and email invite, claiming a home, the homeowner's home page, "Request service", the provider's list of homes | All four demo scenes work, without AI |
| 4. AI and demo readiness | The label reader, note to card, fallbacks, the daily cap, the model timing comparison, remaining rate limits, the phone checklist, the demo data script | The finished Stage 0 demo, ready to show a provider |

Phase 1 plan: [2026-11-26-phase-1-tag-identity.md](2026-11-26-phase-1-tag-identity.md)

## What each phase needs from you

| Phase | Your part | Cost |
|---|---|---|
| 1 | Sign in to Cloudflare once from the terminal. Run two commands that create secrets, so they never pass through the AI. Scan a QR with your iPhone and the borrowed Android phone. Decide whether to keep a private copy of the code on GitHub | $0 |
| 2 | Decide the demo provider's name and which of your email addresses play the tech and the provider office. Probably buy a domain so sign-in codes can be emailed | About $10 to $15 a year for the domain |
| 3 | Play the homeowner on a second email address | $0 |
| 4 | Create a Claude API account and add a few dollars of credit. Photograph the labels on your own equipment for the accuracy check. Choose the model from the timing results | A few dollars of API credit |

## Order and dependencies

The phases run in order. Phase 2 needs the tap passes from Phase 1. Phase 3 needs the records and sign-in from Phase 2. Phase 4 adds AI to screens that already work by typing, which is why AI comes last: every flow has a working manual path before AI is added on top.

## What happens after Stage 0

Not planned here. The spec lists the specs that follow, starting with what the pilot needs: a second provider logging on an existing tag, anonymized history, provider signup and swapping the service button.
