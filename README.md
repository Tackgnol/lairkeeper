# Lairkeeper — Wicked Ones Companion App

Tabletop companion app for **Wicked Ones** built to the [RPG-Tools Standard](./AGENTS.md) (STD-001 to STD-009) and the [build plan](./wicked-ones-companion-handoff/plan/build-plan.md).

## Architecture

One pnpm monorepo and one production container:

- `apps/server` — Fastify 5 server: owns `@tackgnol/rpgtools-shared-auth`, STD-001 `clientIp` rate limiting, `/health`, `/api/join`, `/api/c/:campaignId/stream` (SSE), and mounts `apps/web`.
- `apps/web` — React Router 8 (framework mode, SSR) app organized by atomic design (`atoms → molecules → organisms → templates → pages`) with parchment-and-ink visual system, self-hosted Grenze Gotisch & Alegreya Sans, and English/Polish i18n.
- `packages/contracts` — Frozen branded IDs, UUIDv7 helper, Zod campaign event union, roles, roll & realtime message types.
- `packages/rules` — Pure TypeScript game rules engine (dice pools, character tracks & grants, cycle recovery, dungeon graph & invasion duties, raids/fallout/factions, all 13 calling subsystems).
- `packages/db` — PostgreSQL 17 Drizzle ORM schema, migrations, serialized `writeEvent`/`commit` transaction helper, and per-screen read queries.
- `packages/seed` — 31 CC0 rulebook seed JSON files, idempotent Zod-validated seed loader, and "The Gnawing Deep" demo campaign fixture.
- `tools/art` — `sharp`-based CC0 art pipeline (WebP + PNG) excluding `Clocks/` and the Wicked Ones logo.

## Commands

```bash
pnpm install
pnpm art:fetch
pnpm db:migrate
pnpm seed
pnpm seed:demo
pnpm dev
pnpm lint
pnpm typecheck
pnpm test
pnpm doctor
pnpm test:e2e
```

## Licensing

See [LICENSES.md](./LICENSES.md).
