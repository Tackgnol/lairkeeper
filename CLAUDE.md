# CLAUDE.md — Lairkeeper (Wicked Ones Companion App)

Project-specific decisions and documented exceptions to `AGENTS.md` (STD-001 through STD-009).

## Architectural Decisions (STD-007)

- **Routing mode:** React Router 8 in **framework mode with SSR**, mounted inside Fastify 5 (`apps/server`) via a custom Fastify-to-Web-Request adapter (`apps/server/src/plugins/react-router.ts`) with Vite middleware in development (`@fastify/middie`) and `createRequestHandler(build)` in production. Custom adapter chosen over `@mcansh/remix-fastify` because React Router 8's `RouterContextProvider` middleware API works directly with `createRequestHandler` without version-lag shims.
- **Server state:** TanStack React Query is **not** used because React Router 8 framework-mode loaders and actions are the server-state layer, revalidated on SSE events via `useRevalidator()`.
- **Imagery beside HeroIcons (STD-003):** Interface glyphs (chevrons, plus/minus, close, screen icons) come exclusively from `@heroicons/react/24/outline` wrapped in `components/atoms/Icon/`. Game art (dungeon tokens, portraits, faction banners, dice faces, Quiet Valley map, parchment/charcoal textures) is treated as domain imagery through `Token`, `Portrait`, and `Die` atoms, not an icon set.
- **Database:** PostgreSQL 17 with Drizzle ORM (`drizzle-orm` + `postgres` driver). Better Auth (`@tackgnol/rpgtools-shared-auth`) uses `drizzleAdapter(db, { provider: 'pg' })` so auth tables and campaign tables share one Drizzle schema and one connection pool.
- **Dice engine:** `@tackgnol/rpg-tools-roller` (`OSRandomEngine`) provides the server-side CSPRNG injected into `packages/rules` (`rollPool`). No browser-side dice rolling is permitted.
- **QR codes:** `qrcode` is added alongside the STD-007 baseline to render the table-view join QR code on the GM screen (`WO-067`).
- **Real-time SSE client:** `@microsoft/fetch-event-source` is used to match SCVMrack so credentialed requests and `Last-Event-ID` headers work reliably across browsers without retrying 429s (STD-001).
- **Internationalization:** `i18next` and `react-i18next` (English and Polish), matching SCVMrack.
- **Rough.js:** hand-drawn strokes for clocks, boxes and rules. No STD-007 baseline library draws these.
- **Custom hooks (STD-004 / STD-006):** Keep `Component.tsx` render-only — component-private hooks live in `Component.hooks.ts` inside the component's folder, and lift to `apps/web/app/hooks/` once shared by 2+ components.
- **Local dev persona switching:** `/api/dev/persona` and the home demo launcher require explicit `ENABLE_DEV_AUTH=1` in `.env` (and remain disabled whenever `NODE_ENV=production`). `playwright.config.ts` sets `ENABLE_DEV_AUTH=1` automatically for E2E runs.

## React Doctor Baseline (STD-009)

- Baseline score: **100 / 100** (Great — 0 errors, 0 warnings across 311 files; floor 80, preferred 90+).
- The gate (`tools/doctor-gate.mjs`) fails if the score drops below `.react-doctor-score`. A pull request that raises the score updates that file.

## Open Assumptions Implemented Behind Named Constants

- `Q1`: Working app name `Lairkeeper` (`wicked-ones-companion`); never ships the Wicked Ones logo.
- `Q3`: `DEFAULT_PLAYERS_VOTE_ON_RAIDS = false` (GM toggles per campaign in Setup).
- `Q4`: Polish translation keeps English calling/room/theme proper names and translates descriptions.
- `Q5`: Anonymous sessions last 30 days, renewed on visit.
- `Q6`: GM undo supports compensating the last event only, never deleting event history.
- `R1–R9`: Marked in `packages/rules` and `tools/art` with `// RULES-GAP Rn` comments.
