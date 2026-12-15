# Operations Runbook — Lairkeeper (WO-093)

Production topology: **Cloudflare (TLS) -> Caddy (host, reverse proxy to 127.0.0.1:3000) -> Docker Compose (Fastify + React Router 8 container + Postgres 17)**.

## 1. Fresh Server Deploy

1. Copy `.env.example` to `.env` and set production secrets (`POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, `TABLE_COOKIE_SECRET`, Logto credentials, `GLITCHTIP_DSN`, `PUBLIC_URL`).
2. Start services:
   ```bash
   docker compose -f compose.prod.yaml up -d --build
   ```
3. Run migrations and seed core CC0 reference tables:
   ```bash
   docker compose -f compose.prod.yaml exec app pnpm db:migrate
   docker compose -f compose.prod.yaml exec app pnpm seed
   ```
4. Configure your host Caddy reverse proxy to forward to `127.0.0.1:3000` (ensuring `flush_interval -1` on `/api/c/*/stream` so SSE streams are not buffered) and reload Caddy.

## 2. Verify STD-001 Rate Limit Isolation Live

From two different networks (e.g. office + mobile tether):
```bash
curl -sI https://<your-domain>/api/csrf-token | grep -i ratelimit
```
`x-ratelimit-remaining` must decrement independently per network.

## 3. Nightly Backups & Restore Drill (14-day retention)

Cron job on host (`0 3 * * *`):
```bash
docker compose -f compose.prod.yaml exec -T postgres \
  pg_dump -U lairkeeper lairkeeper | gzip > "/backups/lairkeeper-$(date +%F).sql.gz"
find /backups -name 'lairkeeper-*.sql.gz' -mtime +14 -delete
```

Restore drill:
```bash
gunzip -c /backups/lairkeeper-YYYY-MM-DD.sql.gz | \
  docker compose -f compose.prod.yaml exec -T postgres psql -U lairkeeper lairkeeper
```

## 4. Rollback & Secret Rotation

- **Rollback:** `git checkout <prev-tag> && docker compose -f compose.prod.yaml up -d --build`.
- **Rotate secrets:** update `BETTER_AUTH_SECRET` or `TABLE_COOKIE_SECRET` in `.env` and restart `app` (`docker compose -f compose.prod.yaml up -d app`). Existing table cookies expire immediately and GM re-shares the QR link.
