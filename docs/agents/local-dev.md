# Local dev

## Setup

```sh
pnpm install
pnpm dev            # every app; or pnpm dev:web, pnpm dev:mobile, pnpm --filter app dev (port 3100)
```

`pnpm dev:mobile` needs a dev build on the simulator or phone, not Expo Go (custom native modules): `pnpm -F mobile exec expo run:ios` / `run:android` once per device, or see [device-testing.md](../mobile/device-testing.md).

A new worktree runs `pnpm wt:setup`: it copies the main checkout's `.env`, symlinks its `.env.mobile` and `apps/mobile/credentials/` (store keys, so the store lanes can dry-run), and refuses a `.env` whose `DB_URL` isn't a local database.

## Env files

- `.env`: local dev. `DB_URL` is the Docker Postgres `whocards-pg` on `localhost:5436`, db `whocards`; `.env.prod` holds the prod values.
- `.env.prod`: production, used only with `ENV=prod pnpm …`, by a person.
- `.env.preview`: the Neon preview branch, for pushing schema to it: `ENV=preview pnpm --filter app db:push`.
- `.env.example` lists every variable and which app needs it.

A new variable goes in `packages/env` for its app. For the website, also add it to the explicit list in `apps/website/src/env.ts`: Astro inlines only private vars named in the same file as `import.meta.env`.

## Local database

```sh
docker start whocards-pg                      # created once; data in the whocards-pg volume
pnpm --filter app db:push
```

## Netlify

- Two sites: `whocards-calmly` (website, base `apps/website`) and `whocards-app` (app, base `apps/app`). Each deploys only when files under its base dir change; a root-only change, even `pnpm-lock.yaml`, deploys neither.
- Env vars are per context. Production holds the real values; deploy previews and branch deploys get the Neon preview DB, their own `BETTER_AUTH_SECRET`, no Google and Cloudflare's Turnstile test keys.
- App previews take their auth URL from `DEPLOY_PRIME_URL`, inlined at build time (`apps/app/vite.config.ts`).

## Mac gotchas

- No `jq`: use `gh --jq` or node.
- zsh aborts on an unmatched glob: quote globs or use `git grep`.
