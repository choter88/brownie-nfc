# Brownie

A tag on a home system opens that system's record. This repository holds the Stage 0 demo.

- Design: [docs/superpowers/specs/2026-11-26-stage-0-demo-design.md](docs/superpowers/specs/2026-11-26-stage-0-demo-design.md)
- Roadmap: [docs/superpowers/plans/2026-11-26-stage-0-roadmap.md](docs/superpowers/plans/2026-11-26-stage-0-roadmap.md)
- Pilot MVP, one page: [docs/mvp-spec.md](docs/mvp-spec.md)

## Everyday commands

| Command | What it does |
|---|---|
| `npm install` | Downloads the libraries after a fresh copy of the repository |
| `npm test` | Runs every test |
| `npm run dev` | Runs the app on this computer at http://localhost:8787 |
| `npm run typecheck` | Checks the code for type mistakes |
| `npm run deploy:demo` | Publishes the demo to Cloudflare |
| `npm run seed -- <local or demo> "<provider name>" <tech email> <office email>` | Loads the demo provider, its tech and its office. Running it again renames the provider or changes the addresses |

## Local secrets

Local runs need a file named `.dev.vars`, which git ignores. Create it once:

```bash
printf 'TAG_MASTER_V0=%s\nADMIN_TOKEN=%s\n' "$(openssl rand -hex 32)" "$(openssl rand -hex 16)" > .dev.vars
```

`ADMIN_TOKEN` unlocks the tag simulator at `/sim`. Open `.dev.vars` in an editor to read it.

## Local database tables

Before the first `npm run dev`, create the local tables:

```bash
npx wrangler d1 migrations apply DB --local
```

Run the same command again whenever a new file appears in `migrations/`. Without it, the first tap fails with "no such table".

## Signing in on this computer

Load a demo provider once, with made-up addresses:

```bash
npm run seed -- local "Demo Heating & Air" tech@example.com tech+office@example.com
```

Then sign in at http://localhost:8787/signin as `tech@example.com`. Nothing is emailed on this computer. The code appears in the terminal running `npm run dev`, in a line that starts `{"event":"email"`.

Photos are kept in a local copy of the photo storage, next to the local database.

## The deployed demo

- Address: https://demo.trybrownie.com. The older address, https://tap-demo.peter-hyung-cho.workers.dev, still works.
- Signed in, the front page opens the office page for a provider's member, and "Your systems" for anyone else.
- Simulator: add `/sim` to the address. It needs the admin token.
- Publish a new version: `npm run deploy:demo`
- Apply new database migrations first when there are any: `npx wrangler d1 migrations apply DB --env demo --remote`
- Sign-in codes, invites and service requests are emailed through Resend from `hello@mail.trybrownie.com`, so they reach any address.
- A provider's logo is a file in `public/brand/`, named in the provider's `logo` column.
- Photos are stored in the R2 bucket `tap-demo-photos`.
- Demo controls: add `/sim/roles` to the address. One press signs this device in as the Tech, the Homeowner or the Office, and no other device is signed out. "Show a code for a phone" unlocks a second device by QR code. Like the simulator, this exists only on this computer and on the demo. Replacing the admin token locks Demo controls on every device, but a device that is already signed in as a demo person stays signed in until that person's sessions are deleted from the demo database.
