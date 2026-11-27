# Home systems demo

A tag on a home system opens that system's record. This repository holds the Stage 0 demo.

- Design: [docs/superpowers/specs/2026-11-26-stage-0-demo-design.md](docs/superpowers/specs/2026-11-26-stage-0-demo-design.md)
- Roadmap: [docs/superpowers/plans/2026-11-26-stage-0-roadmap.md](docs/superpowers/plans/2026-11-26-stage-0-roadmap.md)

## Everyday commands

| Command | What it does |
|---|---|
| `npm install` | Downloads the libraries after a fresh copy of the repository |
| `npm test` | Runs every test |
| `npm run dev` | Runs the app on this computer at http://localhost:8787 |
| `npm run typecheck` | Checks the code for type mistakes |
| `npm run deploy:demo` | Publishes the demo to Cloudflare |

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

## The deployed demo

- Address: https://tap-demo.peter-hyung-cho.workers.dev
- Simulator: add `/sim` to the address. It needs the admin token.
- Publish a new version: `npm run deploy:demo`
- Apply new database migrations first when there are any: `npx wrangler d1 migrations apply DB --env demo --remote`
