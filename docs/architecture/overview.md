# Architecture — Hạt Mộc Roastery

Shape: **fullstack** — the approved React design, a Go API, PostgreSQL. Customers never sign in; only the owner and admins do. Payment is cash on delivery, so there is no payment provider.

The detailed data model (`erd.md`) and API contracts (`services.md`) are written by the next two phases and extend this file; they do not redesign it.

## 1. Stack

| Part | Choice | Notes |
|---|---|---|
| Frontend | Vite 6 + React 19 + TypeScript + Tailwind 4, `react-router-dom` 6 | The approved design in `code/frontend/`; served as static files by nginx on port 3000 |
| Backend | Go (module `github.com/ThanhNV121097/project-52befdf5/backend`), stdlib `net/http` + `database/sql` | Listens on `$PORT` (8080) |
| Database | PostgreSQL 16 | Driver `github.com/jackc/pgx/v5` (stdlib adapter). The only dependency the scaffold adds |
| Run | `docker compose --profile local up` | Compose, Dockerfiles and CI are committed and read-only to stories |

## 2. Layout

```
code/frontend/            the design — src/App.tsx, theme.css, content.json are frozen for stories
  src/data/index.ts       the data layer (useCollection / useRecord) — rewritten by the data story to call the API
  src/data/schema.json    field list of the 8 collections — stays; the JSON files beside it are deleted by the data story
  src/lib/mock/           per-story mocks, deleted when the API lands
  src/lib/{story}.ts      per-story API client
code/backend/
  cmd/api/main.go         the one main package: config → open DB → migrate → listen
  internal/migrate/       the migration runner (schema_migrations, advisory lock)
  internal/{feature}/     one package per feature, added by stories (auth, records, orders, uploads, schedule)
  migrations/             {yyyymmddhhmmss}_{name}.up.sql / .down.sql, embedded into the binary by migrations/embed.go
docs/architecture/        overview.md (this), erd.md, services.md
```

`go build ./cmd/api` must stay the single binary — the committed Dockerfile builds exactly `./cmd/api`.

## 3. Request path and URLs

- In a deployment one hostname serves both: Caddy sends `/api/*` to the backend **with the `/api` prefix stripped**, everything else to nginx. So the backend serves `/healthz` and `/v1/...`; the browser calls `/api/v1/...`. Contracts in `services.md` therefore never carry `/api`.
- The front end's base address is `import.meta.env.VITE_API_URL ?? "/api"` (already stated in `src/data/index.ts`). Same origin in production, so no CORS and the session cookie is first-party.
- The collection read API is the one `src/data/index.ts` documents: `GET /v1/{collection}?page=&limit=&sort=&q=&search=&{field}=…` → `{items,total,page,limit}`, and `GET /v1/{collection}/{id}`. Field names are the JSON's (`price_500`, `roast_date`, `_source`).
- Errors are JSON `{"error":{"code","message","details","request_id"}}` (the catalog is in `services.md` §2.3) with the right status (400 malformed or invalid, 401 no session, 403 admin on an owner-only route, 404, 409, 413, 429). The human text is `error.message`. Internal detail goes to the log, never to the response.

## 4. Key decisions

| Decision | Chosen | Rejected, and why |
|---|---|---|
| Router | stdlib `http.ServeMux` with Go 1.22 method+path patterns | chi/gin — nothing here needs middleware trees; one fewer dependency |
| DB access | `database/sql` + pgx stdlib, hand-written parameterised SQL | An ORM (hides the stock and numbering transactions) and sqlc (a code-generation step CI does not run) |
| Migrations | Own ~100-line runner, files embedded with `go:embed` | golang-migrate/goose — the task needs self-migrating on boot with a tracking table; the runner is smaller than the dependency |
| Sessions | Server-side rows in Postgres, opaque random token in an `HttpOnly; Secure; SameSite=Lax` cookie, 7 days | JWT — cannot be revoked, and deactivating an admin must end their sessions at once (AUTH-005) |
| Passwords | Salted slow hash (bcrypt, `golang.org/x/crypto`, added by the auth story) | Plain SHA-2 — not slow |
| CSRF | Cookie is SameSite and state-changing requests also check `Origin` against the request host (AUTH-002.7) | CSRF tokens — extra front-end plumbing for the same guarantee on a same-origin site |
| Uploaded pictures | Stored in a Postgres table (bytea, ≤5 MB, type sniffed from content) and served from `GET /v1/uploads/{id}` | Files on disk — the backend container is `read_only` with only `/tmp`, and the deployment has no volume for it. Object storage — a service the owner has not asked for |
| Money | Whole đồng as `bigint`; never a float | — |
| Stock | Counted in 250 g bags (a 500 g bag takes 2); decremented inside the order transaction with `UPDATE … SET stock = stock - $n WHERE id = $1 AND stock >= $n` | Check-then-write — two customers could take the last bag |
| Order numbers | `hm-` + number from the highest existing, allocated inside the order transaction under a lock | A bare sequence — gaps and the seeded `hm-1048` start would need special handling |
| Times | Stored as written by the design (`2026-11-30T09:12`, Vietnam time); the server computes with `Asia/Ho_Chi_Minh` (tzdata is in the image) | UTC `timestamptz` everywhere — the JSON fields are text and must round-trip unchanged (DATA-001) |
| Monthly orders | An in-process scheduler goroutine, idempotent per delivery per month | A cron container or external queue — one more service for one daily check; idempotence makes two instances safe |
| Rate limiting | Failed-attempt counters in Postgres (by email and by address, 15 minutes) | In-memory counters — lost on restart, wrong with two instances |
| Site inbox | Unchanged: the browser posts to Agent Team through `src/site.ts` (`sendEnquiry`, key and address in `site.json`); the owner's order and monthly-delivery notices use the same call, best effort | A backend SMTP client — the owner reads messages in Agent Team and has supplied no mail account |

## 5. Backend boot sequence (`cmd/api/main.go`)

1. Read `DATABASE_URL` (required) and `PORT` (then `APP_PORT`, then `8080`). Never assemble a DSN from parts.
2. Open the pool and wait for the database (retry up to 30 s — compose already waits, a deployment's shared server may lag).
3. Apply every pending migration in filename order under a Postgres advisory lock, recording each in `schema_migrations(version, applied_at)`. A file containing `CREATE INDEX CONCURRENTLY` runs outside a transaction and must hold only that one statement; every other file runs in one transaction with its `schema_migrations` row. A failure stops the boot.
4. Listen. `/healthz` answers 200 only if `SELECT 1` succeeds (2 s timeout), else 503. Because the listener opens after step 3, a healthy server has migrated.
5. Shutdown on SIGINT/SIGTERM with a 10 s drain.

Stories add their routes in `internal/{feature}` and register them in `main.go`'s `routes()`; they add seeds as migrations or an idempotent start-up step, never by hand.

## 6. Conventions

- **Go**: `gofmt`; packages lowercase singular; errors wrapped with `%w` and context; every I/O call takes a `context` with a timeout; no global state except the logger; tests beside the code, `TEST_DATABASE_URL` read by DB tests, which `t.Skip` when it is unset (CI sets it, applies migrations to the empty database itself).
- **SQL**: tables and columns `snake_case`, plural table names; the API's field names are the schema.json keys, mapped in one place per collection. Every table a story adds ships in a timestamped `.up.sql` and a `.down.sql`. An index on a table that already has rows uses `CREATE INDEX CONCURRENTLY` in its own file.
- **Frontend**: one page per route in `src/pages/{Page}.tsx`, one component per story in `src/components/{Component}.tsx` (PascalCase), a story's API client in `src/lib/{story-slug}.ts`. Only `useCollection` / `useRecord` read records; components never import JSON. Styling is Tailwind utilities naming the design's tokens — no hex, no `rgb()`, no arbitrary values, no palette colours from outside the theme. ESLint at `error`: `max-lines` 300, `complexity` 20, no unused vars, no `any`. `src/theme.css` and `src/index.css` are never edited by a story; the CI token job also checks any extra `.css`.
- **Branches**: `feature/{story}`; a story's UI PR merges before its backend PR.
- **Private data**: customer, phone, address and note of orders and monthly deliveries are returned only to a signed-in session. The public order page returns none of them (ORDERS-002). Passwords and hashes appear in no response and no log.

## 7. Story map

| Story | Backend work | Front-end work |
|---|---|---|
| Site data from the database | Tables for the 8 collections in `schema.json`, seed from `src/data/*.json`, the paged read API, public/private rules | Rewrite `src/data/index.ts` to call the API; delete the JSON files, keep `schema.json` |
| Owner and admin sign-in | `accounts`, `sessions`, `login_attempts`; owner seeded from `ADMIN_INITIAL_PASSWORD`; session middleware | `src/lib/session.ts` keeps `useSession`/`signIn`/`signOut`, now real |
| Admin: beans and site content | Write endpoints per collection, uploads, partial updates, in-use delete checks | Management forms call the API instead of `setCollection` |
| Place orders and monthly deliveries | Price/stock/fee decided by the server, one transaction, order numbering | `placeOrder` / `startSubscription` in `src/lib/orders.ts` |
| Manage orders and monthly deliveries | Status changes, overview figures | Management lists |
| Manage admin accounts | Owner-only account endpoints | `/admin/accounts` |
| Orders from monthly deliveries | The scheduler | none |

## 8. Environment variables

| Service | Key | Meaning |
|---|---|---|
| backend | `DATABASE_URL` | Postgres DSN, injected by compose / the runtime |
| backend | `PORT` (`APP_PORT` fallback) | Listen port, 8080 |
| backend | `ADMIN_INITIAL_PASSWORD` | Secret: the owner's first password. Read by the sign-in story; empty means sign-in is refused and logged |
| frontend | `VITE_API_URL` | Optional API base; default `/api` |
| compose | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `BACKEND_PORT`, `FRONTEND_PORT` | See the root `.env.example` |

`ADMIN_INITIAL_PASSWORD` is requested from the owner as a secret; the deployer writes it to `.env.deploy`. The committed `docker-compose.yml` does not forward it to the backend, so under a bare `docker compose up` sign-in is disabled — use the runtime that injects secrets.

## 9. How to run

- Everything: `cp .env.example .env && docker compose --profile local up --build` → site on `:3000`, API on `:8080`, Postgres internal.
- Backend alone: `cd code/backend && DATABASE_URL=… go run ./cmd/api`; checks `go build ./... && go vet ./... && go test ./...`.
- Frontend alone: `cd code/frontend && npm ci && npm run dev`; checks `npm run lint && npm run build && npm test`.
- Under bare compose the nginx image serves only static files, so the browser's `/api` is not proxied; the runtime and the deployment put both behind one origin (§3).

## 10. Risks and unknowns

- Seeding must copy the JSON verbatim, including `_source` and hidden fields (`_invented`, `items`); an order's `items` come back from rows of `order_lines` (see `erd.md` §1, which replaces the earlier `jsonb` idea).
- `schema.json` is the field source of truth for the generic read API; adding a field means editing both it and a migration.
- The design system may name tokens `src/theme.css` lacks (or the reverse); this task did not edit the token file. CI's token job only warns on drift.
- Uploads in Postgres cost database size; 5 MB per picture and a handful of beans is acceptable, revisit if the owner uploads hundreds.
