# Service & Interface Design — Hạt Mộc Roastery

Last updated: 2026-11-30
Source: `docs/data/SRS.md`, `docs/auth/SRS.md`, `docs/admin/SRS.md`, `docs/orders/SRS.md`, `docs/site/SRS.md`, `docs/architecture/erd.md`, `docs/architecture/overview.md`, `code/frontend/src/data/schema.json`

This file is the contract. The front-end Dev and the back-end Dev both build against it, and the test cases are written from it. Anything it does not say is not promised. Where it departs from a convention or from an earlier document, the departure is named in §8 (Contract evolution) with its reason.

## 1. Service map

```mermaid
flowchart LR
    Browser[Vite + React frontend<br/>customers and owner/admins] -->|"HTTPS /api/v1/* (proxy strips /api)"| API[Go API service]
    API -->|SQL| DB[(PostgreSQL 16)]
    API -. "in-process daily 06:00 VN" .-> Run[Monthly run goroutine]
    Run -->|SQL| DB
    Browser -. "browser-side only, not this API" .-> Inbox[Agent Team site inbox<br/>src/site.ts]
```

| Service | Responsibility | Owns (tables) | Depends on | Deploy unit |
|---|---|---|---|---|
| `api` (Go, one binary `./cmd/api`) | Public read of shop records; order and monthly-delivery placement; sign-in and sessions; admin accounts; content, terms and picture management; order and monthly-delivery management; overview figures; the monthly run | `categories`, `products`, `reviews`, `team`, `faqs`, `shop`, `subscriptions`, `orders`, `order_lines`, `accounts`, `sessions`, `login_attempts`, `uploads` (every ERD entity, exactly one owner) | PostgreSQL 16 via `DATABASE_URL` | one container |

**Why these boundaries** — single service: no boundary justified yet. One team, one database, one deploy cadence, and the stock/number/price rules need one transaction across `products`, `orders` and `order_lines`; splitting them would add network calls and partial failure for no gain in ownership or scaling. Inside the binary the packages are `internal/{records,auth,accounts,uploads,orders,subscriptions,overview,schedule}`; they share the pool but a package only writes the tables listed for it in §3.

Package → tables written: `records` (categories, products, reviews, team, faqs, shop), `auth` (sessions, login_attempts; owner/admin seed in accounts), `accounts` (accounts, sessions delete), `uploads` (uploads), `orders` (orders, order_lines, products.stock), `subscriptions` (subscriptions), `schedule` (orders, order_lines, products.stock). Nothing writes a table outside its row; reads through another package's table go through the SQL it owns.

## 2. Cross-cutting contract

### 2.1 Base

- Base path: `/v1`, the way the backend mounts it, **without `/api`**. Browsers reach it as `/api/v1/...`; the edge proxy strips `/api`. Every path in this file is written the way the backend mounts it. One un-versioned route exists: `GET /healthz`.
- Content type: JSON bodies are `application/json; charset=utf-8`; the one exception is `POST /v1/uploads` (`multipart/form-data`) and `GET /v1/uploads/{id}` (an image).
- Versioning: URL path major version. `/v1` is the only version.
- Trace header: `X-Request-Id` accepted from the caller (kept when it is 8–64 characters of `[A-Za-z0-9_-]`, otherwise replaced), generated if absent, echoed on every response, present in every log line and in `error.request_id`.
- Field naming: JSON keys are `snake_case`. **The eight record collections keep the exact keys of `schema.json`** (`price_500`, `roast_date`, `_source`, `q`, `a`, …) because the front end's data layer depends on them (DATA-002.6). Keys of endpoints that are not record collections are `snake_case` as the conventions say.
- Money: whole đồng as JSON integers, never fractions. Largest accepted value 1 000 000 000 (a guard so numbers stay exact in JavaScript).
- Dates and times: a date is `2026-11-27`. A timestamp the owner reads (`orders.placed`, `subscriptions.started`) is Vietnam time written as the data has it (`2026-11-30T09:12`, `2026-11-30`). Audit timestamps in non-record responses (`created_at`) are RFC 3339 UTC.
- Ids: record ids are the text ids of the data (`cau-dat-bourbon`, `hm-1048`, `s-201`); `accounts` and `uploads` ids are UUID strings. A path id of the wrong shape is a `404 NOT_FOUND`, never a 400.
- Caching: every JSON response carries `Cache-Control: no-store`. The owner's edits must show on the next reload.
- Unknown route → `404 NOT_FOUND`; known path with a method it does not offer → `405 METHOD_NOT_ALLOWED` with an `Allow` header. Both use the error envelope.
- Cross-site writes: any `POST`, `PATCH`, `PUT` or `DELETE` whose `Origin` header is present and is not the request's own origin (`scheme://host` as the edge forwarded it), or whose `Sec-Fetch-Site` is `cross-site`, is refused `403 PERMISSION_DENIED` before anything else is looked at (AUTH-002.7). A request with neither header (curl, tests) is allowed; browsers always send one on a cross-site write.

### 2.2 Authentication and authorization

| Aspect | Decision |
|---|---|
| Mechanism | Server-side session. `POST /v1/sessions` creates a row in `sessions` and sets the cookie. The cookie value is 32 random bytes from `crypto/rand`, base64url; only its SHA-256 is stored (`sessions.token_hash`). There is no signing key and no JWT, so there is no signing secret to manage |
| Cookie | Name `hm_session`; `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800` (7 days) |
| Token lifetime | 7 days from sign-in, no sliding renewal (AUTH-002.1). Expired rows are purged at each sign-in |
| Refresh | None. After 7 days the next management request answers 401 |
| Transport | The cookie. Customers' public endpoints need nothing. There is no `Authorization` header in this product |
| Roles | `owner` (exactly one, `hello@hatmoc.vn`) and `admin`. Customers have no account |
| Enforcement point | One middleware resolves the cookie to an account (or none) and puts it in the request context; each route is registered with its required level: `public`, `session` (owner or admin), `owner`. Per-row checks that depend on data (a draft bean is invisible to the public) are in the handler. A deactivated account's sessions are deleted at deactivation, and the middleware also refuses a session whose account is not `active` |
| Evaluation order | CSRF check → authenticate (401) → authorize (403) → body size and JSON parse (400/413) → field validation (400) → existence (404) → state rules (409). A signed-out caller is always told 401 before anything about the record, including whether it exists |

Starting accounts (declared as secrets; the owner supplies the values in the console):

| Account | Variables | At start |
|---|---|---|
| Owner (`hello@hatmoc.vn`, name "Owner", role `owner`) | `ADMIN_INITIAL_PASSWORD` | Created if no owner exists, `INSERT … ON CONFLICT (email) DO NOTHING`; an existing owner is **never** changed, so a different secret later does not change the password (AUTH-001 AC-3). If the variable is empty and no owner exists, sign-in is not enabled: the service starts, logs why, and `POST /v1/sessions` answers `503 UNAVAILABLE` "Sign-in is not set up yet." |
| One starting admin, so the owner can see the shop as an admin sees it | `ADMIN_EMAIL`, `ADMIN_PASSWORD` | If **both** are non-empty, the password is at least 10 characters and the email is not the owner's, the account is created or **updated** at every start (role `admin`, status `active`, password re-hashed, name "Admin" when new). A pair that is empty or invalid is skipped and logged. This differs from the owner on purpose: the owner's password is a one-time seed by the SRS; this pair is the owner's own test sign-in and follows the secret |

Neither variable has a default or a value in the repository; `.env.example` lists the names only. No secret in this product is generated by the service: sessions use random tokens, not a key, so there is nothing that could silently start as an empty signing key.

### 2.3 Error contract

Every non-2xx response, from every endpoint, has this shape. The one exception is stated in §2.3.1.

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Name is needed",
    "details": [
      { "field": "name", "code": "REQUIRED", "message": "Name is needed" }
    ],
    "request_id": "01HX…"
  }
}
```

- `code` — the closed catalog below. Consumers branch on it.
- `message` — display text, safe to show. **Where the SRS gives the exact words of a refusal ("Email or password is wrong", "<name> is sold out.", "We do not deliver to that district."), those words are what the server sends**, because the screens show the server's message (ORDERS-003.5, ADMIN-006.3) and the test cases assert them. They are display text, not a branching key.
- `details` — always present, `[]` when empty. One item per field problem: `field` (the request key; `lines[1].quantity` for a nested one; the query parameter for a query problem), `code` (a short upper-snake reason from §2.3.2), `message`, and optionally `count` (an integer: bags left, or how many records block a delete). For a failure with details, `error.message` is the message of the first detail. All field problems are collected and returned together (a form shows every message), except the cross-record checks of ORDERS-001 which stop at the first line that fails.
- `request_id` — the `X-Request-Id` of the response.

**Error catalog** — the full closed set for this project.

| Code | HTTP | Meaning | Retryable |
|---|---|---|---|
| `MALFORMED_REQUEST` | 400 | Body is not valid JSON or not the declared type, has trailing data, a field has the wrong JSON type, the body carries a field this contract does not define (or one that is read-only), a query parameter/filter/sort/search names a field the collection does not have | no |
| `VALIDATION_FAILED` | 400 | Well-formed request whose values break a rule: blank, length, range, format, not a whole number, unknown reference, district not served, honeypot filled, file of the wrong kind or size | no |
| `UNAUTHENTICATED` | 401 | No session, an expired or ended session, or a deactivated account | no |
| `INVALID_CREDENTIALS` | 401 | Sign-in refused: wrong password, unknown email or deactivated account — one identical answer for all three | no |
| `PERMISSION_DENIED` | 403 | Authenticated but not allowed (an admin on an owner-only route), or a cross-site write | no |
| `NOT_FOUND` | 404 | The route, the record or the path id does not exist, or is hidden from this caller (a draft bean for the public) | no |
| `METHOD_NOT_ALLOWED` | 405 | The path exists, the method does not | no |
| `EMAIL_TAKEN` | 409 | An account with that email (ignoring case) already exists | no |
| `IN_USE` | 409 | A bean, or an origin, is still referenced and cannot be deleted; `details[].count` says by how many | no |
| `OWNER_PROTECTED` | 409 | The owner account cannot be deactivated or have its password reset here | no |
| `INVALID_TRANSITION` | 409 | A status change the rules forbid | no |
| `STATUS_CHANGED` | 409 | The order was changed by someone else since the caller read it | after a reload |
| `OUT_OF_STOCK` | 409 | An ordered bean has fewer bags than the order needs; `details[].count` = 250 g bags left | no |
| `BEAN_UNAVAILABLE` | 409 | An ordered bean is a draft, deleted, or (for a monthly delivery) has no bags left | no |
| `PAYLOAD_TOO_LARGE` | 413 | The request body is over the cap of §6 | no |
| `RATE_LIMITED` | 429 | Too many attempts; `Retry-After` (seconds) is sent | yes, after the wait |
| `INTERNAL` | 500 | Unexpected failure, including a query or insert that failed; the detail is logged with the `request_id`, never returned | yes |
| `UNAVAILABLE` | 503 | The database refused the connection or the request timed out, the process is shutting down, or sign-in is not set up | yes |

Statuses differ from the conventions' default in one place: **`VALIDATION_FAILED` is 400, not 422**, because the SRS fixes 400 for every invalid-input case (ORDERS-001, ORDERS-004, DATA-002) and the test cases assert it. `MALFORMED_REQUEST` and `VALIDATION_FAILED` remain two codes so a client can tell "I sent the wrong shape" from "the value is not allowed".

#### 2.3.1 The one non-envelope response

None. Every error, including 404 and 405 for unknown routes, uses the envelope. (`GET /healthz` answers `200 {"status":"ok"}` or `503` with the same envelope.)

#### 2.3.2 Detail codes

`REQUIRED`, `TOO_LONG`, `TOO_SHORT`, `OUT_OF_RANGE`, `NOT_WHOLE_NUMBER`, `INVALID_FORMAT`, `INVALID_DATE`, `NOT_ONE_OF`, `UNKNOWN_REFERENCE`, `TOO_MANY_ENTRIES`, `DISTRICT_NOT_SERVED`, `BAG_LIMIT_EXCEEDED`, `NOT_ALLOWED` (the honeypot), `UNSUPPORTED_FILE`, `IN_USE`, `OUT_OF_STOCK`, `BEAN_UNAVAILABLE`, `UNKNOWN_FIELD`. A client may branch on them for field placement; the set can only grow (§8).

### 2.4 Pagination

One scheme for every list in the project, offset-based, because the SRS fixes it and the data layer is built on it (DATA-002; all lists are small and admin- or shop-sized):

```
GET /v1/products?page=2&limit=12
```

```json
{ "items": [ … ], "total": 31, "page": 2, "limit": 12 }
```

| Aspect | Decision |
|---|---|
| Style | offset: `page` (1-based) and `limit` |
| Default | `page=1`, `limit=12` |
| Max limit | 100. **A larger limit is reduced to 100, and the answer's `limit` says 100** — the SRS requires clamping here (DATA-002.2); this is the one place the project clamps, and `limit` in the answer is how the caller learns of it |
| Invalid | `page` or `limit` that is not a whole number ≥ 1 (`0`, `-1`, `abc`, `2.5`) → `400 VALIDATION_FAILED`, detail `field` = the parameter, code `OUT_OF_RANGE` / `NOT_WHOLE_NUMBER` |
| Past the last page | `200` with `items: []` and the real `total` |
| `total` | Every match of the filter and search, not just this page |
| Default sort | The data's own order: `seq` ascending (seed order, new records after it). Always unique, so two identical reads list the same ids in the same order. A requested `sort` breaks ties by `seq` ascending |
| Wrapper | `items`, not `data` — the front end's `useCollection` reads `items`/`total`; this is a named exception to the conventions' `{"data": []}` |

Lists that are not record collections (`GET /v1/accounts`) use the same envelope and the same parameters.

### 2.5 Validation boundary

The edge is the HTTP handler layer (`internal/*/handler.go`): each handler decodes the body with `DisallowUnknownFields`, rejects trailing data, then validates every field (type, range, length, format, enum, reference) **before** it opens a transaction. Code below the handler (stores, SQL) trusts what it receives and enforces only what the database checks anyway (`CHECK`, `FOREIGN KEY`, `UNIQUE`), mapping a violation it did not expect to `INTERNAL`.

Rules that apply everywhere:

1. **A request field the contract does not define is rejected with `400 MALFORMED_REQUEST`** (detail code `UNKNOWN_FIELD`), never ignored. So is a **read-only** field (`id`, `_source`, `_invented`, `items`, `seq`) in a write body, and a query parameter an endpoint does not define. A client's typo must not look like success.
2. Required means required: a required key that is missing or `null` → `VALIDATION_FAILED` with code `REQUIRED`. Strings are trimmed of surrounding whitespace before the checks; lengths count characters (runes), not bytes.
3. Wrong JSON type (a string where a number is expected, an object for a list) → `MALFORMED_REQUEST`. A number that is not whole where a whole number is required (`2.5`, `175000.5`) → `VALIDATION_FAILED` `NOT_WHOLE_NUMBER`.
4. A `PATCH` body carries only the keys to change; an absent key means unchanged. `null` is accepted **only** for `reviews.rating` and `team.since` (to clear them); every other optional field is cleared with `""` (or `[]` for lists). `{}` is a no-op that returns the record.
5. A picture address field (`image`, `image_back`, `image_detail`) holds `""`, `/images/<file>` (`^/images/[A-Za-z0-9._-]{1,120}$`) or `/api/v1/uploads/<uuid>`; anything else → `VALIDATION_FAILED` `INVALID_FORMAT`. It need not point to an upload that exists.
6. The honeypot: `website` on `POST /v1/orders` and `POST /v1/subscriptions` is a defined, optional string; when it is present and not empty after trimming → `400 VALIDATION_FAILED`, detail `website` / `NOT_ALLOWED`, and nothing is saved (ORDERS-001.11).
7. Date fields: a real calendar date in `YYYY-MM-DD` (`2026-02-30` → `INVALID_DATE`). "Current year" bounds (`team.since`, `shop.founded`) use the Vietnam-time year.

### 2.6 Idempotency

- `GET`, `DELETE` and `PATCH` with absolute values are safe to repeat. A repeated `DELETE` answers `404` the second time (the SRS needs the "no longer exists" alert), not `204`.
- **No endpoint accepts an `Idempotency-Key`.** The ERD has no table to keep keys in, and adding one is a schema change that nobody has asked for. The protection against a double submit is the screen's disabled button (ORDERS-003.2, ORDERS-004.7) and, for status changes, the compare-and-set of `PATCH /v1/orders/{id}/status`. A customer whose request timed out and who presses again can create a second order; the owner sees both and cancels one. This is recorded in §9 as a non-blocking question.
- The monthly run is idempotent by construction: one order per delivery per calendar month (`uq_orders_subscription_period`, `ON CONFLICT DO NOTHING`), §4.

## 3. Endpoints

**Common errors** — stated once, not repeated in each table. Every endpoint can return `INTERNAL` (500) and `UNAVAILABLE` (503). Every endpoint that takes a body can also return `MALFORMED_REQUEST` (400: bad JSON, wrong type, undefined or read-only field), `PAYLOAD_TOO_LARGE` (413) and, for any `POST`/`PATCH`/`DELETE`, the cross-site `PERMISSION_DENIED` (403) of §2.1. Every endpoint with a path id can return `NOT_FOUND` for an id of the wrong shape. Each table below lists only the codes beyond these.

**Auth levels** — `public`: no session; `session`: owner or admin; `owner`: owner only. A route above `public` answers `UNAUTHENTICATED` (401) with no session and, for `owner`, `PERMISSION_DENIED` (403) to an admin's session. These two rows are therefore not repeated either.

| # | Endpoint | Auth | Traces to |
|---|---|---|---|
| 3.1 | `GET /healthz` | public | operations |
| 3.2 | `POST /v1/sessions` · `GET /v1/sessions/current` · `DELETE /v1/sessions/current` | public · session · public | AUTH-001, AUTH-002, AUTH-003 |
| 3.3 | `GET /v1/accounts` · `POST /v1/accounts` · `POST /v1/accounts/{id}/deactivate` · `POST /v1/accounts/{id}/reactivate` · `PUT /v1/accounts/{id}/password` | owner | AUTH-004, AUTH-005, AUTH-006 |
| 3.4 | `GET /v1/{collection}` · `GET /v1/{collection}/{id}` | public / session per collection | DATA-001…006, ORDERS-005, ORDERS-007, SITE-001…011 |
| 3.5 | `POST /v1/{collection}` · `PATCH /v1/{collection}/{id}` · `DELETE /v1/{collection}/{id}` (writable collections) · `PATCH /v1/shop/hat-moc` | session; shop: owner | ADMIN-001…004, ADMIN-006 |
| 3.6 | `POST /v1/uploads` · `GET /v1/uploads/{id}` | session · public | ADMIN-005 |
| 3.7 | `POST /v1/orders` · `GET /v1/order-confirmations/{id}` · `PATCH /v1/orders/{id}/status` | public · public · session | ORDERS-001, 002, 003, 005, 006 |
| 3.8 | `POST /v1/subscriptions` · `PATCH /v1/subscriptions/{id}/status` | public · session | ORDERS-004, ORDERS-007 |
| 3.9 | `GET /v1/overview` | session | ORDERS-008 |

### 3.1 `GET /healthz`

**Purpose** — liveness and database reachability. **Auth** — public. Runs `SELECT 1` with a 2 s timeout. `200 {"status":"ok"}`; `503 UNAVAILABLE` otherwise. A healthy answer means migrations have already been applied (the listener opens after them).

### 3.2 Sessions

#### `POST /v1/sessions` — sign in

**Purpose** — start a session. **Traces to** — AUTH-001.2–8, AUTH-003.3–5. **Auth** — public.

| Field | Type | Required | Constraints | Description |
|---|---|---|---|---|
| `email` | string | yes | after trimming 1–254 characters; compared lower-cased | The account's email |
| `password` | string | yes | 0–1000 characters; may be empty (an empty password is sent and refused like a wrong one, AUTH-001.6) | The password |

**Success** — `200`, with `Set-Cookie: hm_session=…`:

```json
{ "account": { "id": "0b8f…", "email": "hello@hatmoc.vn", "name": "Owner", "role": "owner" } }
```

`role` is `owner` or `admin` (lower case, the values of the ERD); nothing else about the account, never a hash.

| Code | HTTP | Trigger |
|---|---|---|
| `VALIDATION_FAILED` | 400 | `email` empty after trimming → detail `email` / `REQUIRED`, message "An email address is needed" |
| `INVALID_CREDENTIALS` | 401 | Unknown email, wrong password or deactivated account. **Identical status, body and (within normal jitter) timing** for all three: when the email is unknown the server still runs one bcrypt comparison against a fixed dummy hash. Message "Email or password is wrong", detail `email` / `INVALID_CREDENTIALS` |
| `RATE_LIMITED` | 429 | See below. Message "Too many attempts. Try again in N minutes." (N rounded up, at least 1), detail `email`, `Retry-After` in seconds |
| `UNAVAILABLE` | 503 | Database down, or no owner exists and `ADMIN_INITIAL_PASSWORD` is empty ("Sign-in is not set up yet.") |

**Notes**
- Limits (AUTH-003.3–4), counted from `login_attempts` (failures only, both the email and the address): an email with **5 or more** failures whose newest is within 15 minutes → 429; an address with **20 or more** failures in 15 minutes → 429. The 5th failure itself answers 401 (it is the 6th attempt that finds 5 failures). A request answered 429 records nothing, so it never extends the lock. The check runs **before** the password is looked at, so the right password during a lock still gets 429. It applies identically to an email that has no account. A successful sign-in deletes that email's failures.
- Client address: the right-most entry of `X-Forwarded-For` (the one the edge proxy appended), else the socket address.
- On success the server deletes expired sessions, inserts the session (`expires_at = now() + 7 days`) and sets the cookie. Another browser's session for the same account is untouched (AUTH-002 AC-13).
- Not idempotent; each success makes a new session.

#### `GET /v1/sessions/current` — who am I

**Purpose** — the gate's question. **Traces to** — AUTH-002.2–3, 5. **Auth** — session. **Success** — `200` the same `{ "account": { id, email, name, role } }`. **Errors** — `UNAUTHENTICATED` 401 for no cookie, an unknown or expired token, or a deactivated account. The site treats any failure to answer as signed out (AUTH-002 failure table); that is client behaviour, not a status the server picks.

#### `DELETE /v1/sessions/current` — sign out

**Purpose** — end this browser's session. **Traces to** — AUTH-002.4. **Auth** — public (so a stale cookie can still be cleared). **Success** — `204`, deletes the session row by id and sends `Set-Cookie: hm_session=; Max-Age=0`; a request with no valid session also answers `204` (signing out twice is harmless — the one `DELETE` that is idempotent). Other sessions of the account stay. **Errors** — none beyond the common ones.

### 3.3 Accounts (owner only)

An account in a response: `{ "id": "uuid", "name": "Lan", "email": "lan@hatmoc.vn", "role": "admin", "status": "active", "created_at": "2026-11-30T02:15:00Z" }`. `role` ∈ `owner`, `admin`; `status` ∈ `active`, `deactivated`. **No password, hash or token is ever returned or logged.**

#### `GET /v1/accounts`

**Traces to** — AUTH-004.1, 5. **Auth** — owner.

| Name | In | Type | Required | Constraints | Description |
|---|---|---|---|---|---|
| `page`, `limit` | query | int | no | §2.4 | Paging |
| `status` | query | enum | no | `active`, `deactivated`; empty filters nothing | Status filter |
| `q` | query | string | no | ≤ 100 chars | Words matched against name and email, ignoring case and accents |

**Success** — `200` `{ "items": [account…], "total": n, "page": 1, "limit": 12 }`, owner first, then oldest first, `id` as the tiebreaker. **Errors** — `VALIDATION_FAILED` (bad `page`/`limit`/`status`); `MALFORMED_REQUEST` for any other query parameter.

#### `POST /v1/accounts` — add an admin

**Traces to** — AUTH-004.2–3, 6. **Auth** — owner.

| Field | Type | Required | Constraints |
|---|---|---|---|
| `name` | string | yes | 1–80 |
| `email` | string | yes | trimmed, lower-cased, ≤ 254, looks like `local@domain.tld` ("Enter a valid email address") |
| `password` | string | yes | at least 10 and at most 200 characters ("Use at least 10 characters") |

**Success** — `201`, `Location: /v1/accounts/{id}`, body the new account (`role` `admin`, `status` `active`). The role is never taken from the request. The new admin can sign in at once.

| Code | HTTP | Trigger |
|---|---|---|
| `VALIDATION_FAILED` | 400 | Missing name, malformed email, password under 10 characters (9 refused, 10 accepted) — one detail per field |
| `EMAIL_TAKEN` | 409 | The email exists ignoring case, including the owner's. Detail `email`, message "That email already has an account". Backed by the unique index, so two simultaneous adds give one 201 |

#### `POST /v1/accounts/{id}/deactivate` and `POST /v1/accounts/{id}/reactivate`

**Traces to** — AUTH-005. **Auth** — owner. No body (a body is `MALFORMED_REQUEST`). **Success** — `200` the account. Deactivating deletes every session of that account in the same transaction (its next request answers 401) and blocks its sign-in; reactivating sets `active`. Repeating either is a `200` no-change.

| Code | HTTP | Trigger |
|---|---|---|
| `NOT_FOUND` | 404 | No such account |
| `OWNER_PROTECTED` | 409 | The target is the owner (deactivate; reactivate is never needed for it). Message "The owner account cannot be deactivated." |

There is no endpoint that deletes an account.

#### `PUT /v1/accounts/{id}/password` — reset an admin's password

**Traces to** — AUTH-006. **Auth** — owner. Body `{ "password": "…" }` (required, 10–200 characters). **Success** — `204`. In one transaction: replaces the hash, deletes all that account's sessions, deletes `login_attempts` rows of that email. `PUT` because the call replaces the whole resource `password`, and repeating it with the same body has the same result.

| Code | HTTP | Trigger |
|---|---|---|
| `VALIDATION_FAILED` | 400 | Under 10 characters — message "Use at least 10 characters" |
| `NOT_FOUND` | 404 | No such account |
| `OWNER_PROTECTED` | 409 | Target is the owner (its password comes from the secret) |

### 3.4 Reading the records — `GET /v1/{collection}` and `GET /v1/{collection}/{id}`

**Purpose** — the one read API the front end's `useCollection`/`useRecord` call (DATA-002…006). **Traces to** — DATA-001…006, ORDERS-005.1–2, ORDERS-007.1, SITE-001…011 (every screen that shows a record).

`{collection}` is one of the eight names in the table. Any other name → `404 NOT_FOUND`. (These are the data's names, not kebab-case plurals: the data layer and `schema.json` fix them.)

| `{collection}` | Label | Who may read | Private fields (only to a session) |
|---|---|---|---|
| `products` | Beans | **Public: only `status = live`.** Session: all | — |
| `categories` | Origins | public | — |
| `reviews` | Reviews | public | — |
| `team` | Team | public | — |
| `faqs` | Questions | public | — |
| `shop` | Delivery and terms | public (one record, id `hat-moc`) | — |
| `orders` | Orders | **session only** (no session → 401 for the list **and** for one id, so existence is never revealed) | `customer`, `phone`, `address`, `note` |
| `subscriptions` | Monthly deliveries | **session only** | `customer`, `phone`, `address` |

#### List — `GET /v1/{collection}`

| Name | In | Type | Required | Constraints | Description |
|---|---|---|---|---|---|
| `page`, `limit` | query | int | no | §2.4 | Paging |
| `sort` | query | string | no | one field name from the sortable set, `-` prefix for descending; absent = default order | Sort. Ties break by `seq` ascending (DATA-003.4) |
| `q` | query | string | no | ≤ 200 chars; empty or spaces filters nothing | Free text: every whitespace-separated word must occur (substring) in at least one searched field, ignoring case and accents (`unaccent(lower())`; `dak` finds `Đắk Lắk`) |
| `search` | query | string | no | comma-separated field names the caller may read | The fields `q` is matched against. Absent: for beans/origins/reviews/team/faqs, every text, longtext and list field the caller may read; for `orders` `id,customer,phone`; for `subscriptions` `id,customer,phone,district` |
| `{field}` | query | string | no | a non-hidden field of the collection (plus `id` and `_source`); repeat to mean "any of" (`category=a&category=b`); empty value filters nothing | Equality filter. Different fields combine with AND. A list field (`notes`, `brew`) matches when it holds the value |
| `{field}_gte`, `{field}_lte` | query | string | no | `field` of type number, price or a date/time text field (`roast_date`, `date`, `started`, `placed`) | Inclusive range. A value for a `placed` bound written `YYYY-MM-DD` compares the date part, so `placed_lte=2026-11-30` includes the whole day |

**Sortable fields** — every non-hidden scalar field of the collection, plus `id`; list fields and hidden fields are not. Text sorts after accent and case folding. **Filterable fields** — the same plus list fields; hidden fields (`_invented`, `items`) are not filterable.

**Query rules**
- A filter, range, `sort` or `search` field that is not in the collection's `schema.json` (or is hidden) → `400 MALFORMED_REQUEST`, detail `field` = the parameter name as sent, code `UNKNOWN_FIELD`. A `search` field the caller may not read (a private field, signed out) → the same 400 (DATA-003 failure table). A query parameter that is none of the above is the same 400.
- A number or price filter/range whose value is not a number → `400 VALIDATION_FAILED` naming the parameter.
- **Public caller on `products`**: `status=live` is applied whatever the request says; `?status=draft` therefore lists 0 items; drafts are absent from `items` and `total` (DATA-005.1).
- `orders` and `subscriptions` need a session even to be listed (`401 UNAUTHENTICATED`). The managed lists use `status`, `district`, `placed_gte`/`placed_lte`, `q` and `sort=-placed` (orders). For `orders`, `q` that is only digits also matches the order number (`1048` finds `hm-1048`), and a `q` word of digits matches `phone` with spaces, dots, hyphens and a leading `+` removed from both sides (`0901234567` finds `0901 234 567`).
- The reference fields are plain ids: `products.category`, `reviews.product`, `subscriptions.bean` (empty text `""` for the roaster's choice).

**Success** — `200 { "items": [record…], "total": n, "page": p, "limit": l }`.

**Record shape** — exactly the keys of the collection in `schema.json` plus `id` and `_source`, with these exact conventions (DATA-002.6):

| Collection | Notes on the shape |
|---|---|
| all | `_source` is `owner`, `assumed` or `web:<page>`; hidden fields are returned (`products._invented`: string list; `orders.items`: see below) |
| `products` | `price`, `price_500`, `stock`: integers. `roast_date`: `"2026-11-27"` or `""`. `notes`, `brew`, `_invented`: string lists. Pictures: addresses (§2.5 rule 5) or `""` |
| `reviews` | `rating`: integer 1–5 or `null`. `date`: date or `""`. `product`: bean id or `""` |
| `team` | `since`: integer or `null` |
| `shop` | `districts`: string list in order; `kg_per_week`: number; the rest integers or text |
| `subscriptions` | `bean`: bean id or `""`; `size` `250g`/`500g`; `grind` `whole`/`phin`/`pour-over`/`espresso`; `status` `active`/`paused`/`cancelled`; `started`: `2026-11-30`. `customer`, `phone`, `address` are present (the collection needs a session) |
| `orders` | `status` ∈ `new`, `roasting`, `out`, `delivered`, `cancelled`; `payment` `cod`; `placed` `2026-11-30T09:12`; `items`: `[{ "id": "bean-id-or-empty", "name", "variant": "500 g · Pour-over", "qty": 1, "price": 330000, "image": "" }]` in line order, built from `order_lines`; `summary`: one `<qty> × <name> (<variant>)` line per item joined by `\n`; `customer`, `phone`, `address`, `note` present |

Other private-field rule: a collection's response never contains a field the caller may not read; there is no masking.

**Errors (list)** — `VALIDATION_FAILED` 400 (bad `page`/`limit`/number), `MALFORMED_REQUEST` 400 (unknown field/parameter), `NOT_FOUND` 404 (unknown collection), `UNAUTHENTICATED` 401 (`orders`, `subscriptions` without a session).

#### One record — `GET /v1/{collection}/{id}`

No query parameters (any → `MALFORMED_REQUEST`). **Success** — `200` the record shape above. **Errors** — `NOT_FOUND` 404 for an id that does not exist, and for a draft bean read without a session; `UNAUTHENTICATED` 401 for `orders`/`subscriptions` without a session (checked first, whatever the id).

**Notes** — read-only, no side effects. Seeds: the eight collections are filled once by the seed migration of the ERD (§8 there) from `src/data/*.json`, so `GET`s answer from the first start; a restart never re-adds a record the owner deleted (DATA-001.3–4). A `products` JSON key not in `schema.json` (`_picture`) is not stored (§9).

### 3.5 Writing content — `POST`, `PATCH`, `DELETE`

**Purpose** — the owner's and admins' management of beans, origins, reviews, team, questions and the shop's terms. **Traces to** — ADMIN-001…004, ADMIN-006, AUTH-003.1–2. **Auth** — session for everything here except `PATCH /v1/shop/hat-moc`, which is owner only (an admin's session → `403`; no session → `401`). The shop record cannot be created or deleted: `POST /v1/shop` and `DELETE /v1/shop/hat-moc` → `405 METHOD_NOT_ALLOWED`. `orders` and `subscriptions` have no create, edit or delete here (they have §3.7 and §3.8): `POST`/`PATCH`/`DELETE` on them → `405`.

Writable collections: `products`, `categories`, `reviews`, `team`, `faqs`, and `PATCH` on `shop`.

#### `POST /v1/{collection}` — create

Body: the writable fields below; read-only keys → `MALFORMED_REQUEST`. **Success** — `201`, `Location: /v1/{collection}/{id}`, body the full record. The id is made by the server: for beans and origins the name with accents removed (`đ` → `d`), lower-cased, runs of anything outside `a-z0-9` replaced by one hyphen, trimmed of hyphens; empty result → `bean` / `origin`; if taken, `-2`, `-3`, … (`test-bean`, `test-bean-2`); two simultaneous creates retry on the primary-key conflict up to 5 times. Reviews, team and questions get `r-`, `t-`, `f-` + 8 lower-case hex characters. `_source` is `owner`.

#### `PATCH /v1/{collection}/{id}` — change fields

Body: any subset of the writable fields; **only those keys are written, in a single `UPDATE … SET col = $n` of exactly those columns**, so a bag taken by an order while the form was open is not put back (ADMIN-001.5, AC-13). Two people editing the same record: the later request wins for the keys it sent; there is no version check. **Success** — `200` the full record. The id never changes.

#### `DELETE /v1/{collection}/{id}`

**Success** — `204`. Deleting needs no other record to change for reviews, team and questions.

**Delete refusals (`409 IN_USE`)** — the bean or origin is referenced:

- Bean: counted from `reviews.product_id` and `subscriptions.bean_id`. Message `This bean is used by 2 reviews and 1 monthly delivery, so it cannot be deleted. Change or remove them first.` — each part only when its count is above 0, singular for 1 (`1 review`, `1 monthly delivery`), joined by ` and `. Details: `[{ "field": "reviews", "code": "IN_USE", "count": 2, "message": … }, { "field": "subscriptions", "code": "IN_USE", "count": 1, … }]`. Orders never block (their lines hold a copy, ERD §3.9).
- Origin: counted from `products.category_id` (draft and live). Message `This origin has 4 beans, so it cannot be deleted. Move or delete the beans first.` (`1 bean`); detail `field` `products`.
- The database's `RESTRICT` backs both: a delete that loses a race to a new review fails the same way and answers the same 409 with a recount.

#### Writable fields and rules

Lengths are characters after trimming. "optional" means the key may be omitted on `POST` (the default shown applies) and is clearable on `PATCH`.

**`products`**

| Field | Type | `POST` | Rules |
|---|---|---|---|
| `name` | string | required | 1–120 ("Name is needed" when empty) |
| `category` | string | required | an existing origin id, else `UNKNOWN_REFERENCE` on `category` |
| `roast` | enum | required | `light`, `medium`, `dark` |
| `process` | enum | optional, `""` | `""`, `washed`, `natural`, `honey` |
| `price`, `price_500` | integer | required | 0 – 1 000 000 000 (`-1` → `OUT_OF_RANGE`; `0` accepted) |
| `roast_date` | string | optional, `""` | `""` or a real date `YYYY-MM-DD` |
| `stock` | integer | optional, `0` | 0 – 1 000 000 (bags of 250 g; `2.5` → `NOT_WHOLE_NUMBER`) |
| `status` | enum | optional, **`draft`** | `draft`, `live` — a bean added without a status is a draft |
| `fact` | string | optional | ≤ 2000 |
| `description`, `recipe` | string | optional | ≤ 2000 |
| `notes`, `brew` | list of string | optional, `[]` | ≤ 12 entries, each 1–120 characters; blanks dropped |
| `altitude`, `variety`, `producer` | string | optional | ≤ 120 |
| `image`, `image_back`, `image_detail` | string | optional | §2.5 rule 5 |

**`categories`** — `name` (required, 1–80), `region` (optional, ≤ 120), `line` (optional, ≤ 2000), `image` (optional, §2.5 rule 5).

**`reviews`** — `name` (required, 1–80), `text` (required, 1–2000), `district` (optional, ≤ 80), `rating` (optional integer 1–5 or `null`; `6` and `0` → `OUT_OF_RANGE`), `date` (optional, `""` or a real date), `product` (optional, `""` or an existing bean id of any status, else `UNKNOWN_REFERENCE`).

**`team`** — `name` (required, 1–80), `role` (optional, ≤ 80), `line` (optional, ≤ 2000), `since` (optional integer 1900 – current Vietnam-time year, or `null`; `2999` → `OUT_OF_RANGE`).

**`faqs`** — `q` (required, 1–2000), `a` (required, 1–2000).

**`shop`** (`PATCH` only; owner) — `delivery_fee`, `free_over` (integer 0 – 1 000 000 000); `delivery_days`, `roast_days` (≤ 200); `cutoff`, `cancel_window`, `sold_out`, `sub_rules` (≤ 2000); `districts` (list of string; each trimmed, blanks dropped, repeats removed keeping the first, each ≤ 80, at most 100; **at least one must remain** — an empty result is `VALIDATION_FAILED` on `districts` / `REQUIRED`; `["Quận 1","","Quận 1","Quận 3"]` is saved and returned as `["Quận 1","Quận 3"]`); `sub_discount` (integer 0–100); `sub_ship_day` (integer 1–28); `founded` (integer 1900 – current year); `kg_per_week` (number 0 – 1 000 000, at most 2 decimals). New terms apply to orders and monthly deliveries made after the save; placed orders keep their own fee and total because they copied them (ORDERS-001.10).

**Errors (3.5)**

| Code | HTTP | Trigger |
|---|---|---|
| `VALIDATION_FAILED` | 400 | Any rule above — one detail per field, so the form puts each message on its field |
| `NOT_FOUND` | 404 | `PATCH`/`DELETE` of an id that does not exist (message "This bean no longer exists." for beans, "This record no longer exists." for the rest) |
| `IN_USE` | 409 | `DELETE` refused as above |
| `METHOD_NOT_ALLOWED` | 405 | A method the collection does not offer (see above) |

**Notes** — a public read after a successful write returns the saved values (a write is one committed transaction). A refused write changes nothing. Not idempotent for `POST`. `PATCH /v1/shop/hat-moc` is `PATCH`, not `PUT`: AUTH-003 AC-4 writes `PUT shop/hat-moc` to name the operation; the contract's method is `PATCH`, and `PUT` there answers `405`.

### 3.6 Pictures

#### `POST /v1/uploads` — upload a picture

**Purpose** — store a JPEG, PNG or WebP and answer its address. **Traces to** — ADMIN-005. **Auth** — session.

**Request** — `multipart/form-data` with exactly one part, named `file`. Any other part, a second `file`, or a request that is not multipart → `400 MALFORMED_REQUEST`. The body is read through a limit of 6 MiB (5 MiB + 1 MiB of multipart overhead); over that → `413 PAYLOAD_TOO_LARGE`.

**Success** — `201`, `Location: /api/v1/uploads/{id}`:

```json
{ "id": "5c0e…", "url": "/api/v1/uploads/5c0e…", "content_type": "image/png", "size_bytes": 1048576 }
```

`url` is the string a record stores in `image*`. It carries the `/api` prefix on purpose: it is an address a browser opens, and the edge proxy is what strips it.

| Code | HTTP | Trigger |
|---|---|---|
| `VALIDATION_FAILED` | 400 | The file is empty, is over 5 242 880 bytes (5 MiB exactly is accepted, one byte more is refused), or its **content** is not JPEG, PNG or WebP. The kind is decided from the first 512 bytes (`http.DetectContentType`), never from the part's file name or declared type — a text file called `photo.jpg` is refused. Detail `file` / `UNSUPPORTED_FILE`, message "Use a JPEG, PNG or WebP picture of 5 MB or less." |

**Notes** — the client's file name is discarded; the stored name is a server-made UUID and nothing is written to a file system (the bytes go to `uploads.data`). A failure to store answers `500 INTERNAL`; the screen shows "The picture could not be uploaded. Please try again." on any non-2xx other than the 400. Never idempotent: two uploads make two rows; a replaced picture's row is left in place (ADMIN scope). Per-account limit: 30 uploads a minute (`429 RATE_LIMITED`).

#### `GET /v1/uploads/{id}` — view a picture

**Auth** — public (ADMIN-005.5). **Success** — `200`, the image bytes, `Content-Type` from the row, `X-Content-Type-Options: nosniff`, `Cache-Control: public, max-age=31536000, immutable`, a strong `ETag` (the id; `If-None-Match` → `304`). This is the one JSON-less response and the one response without `no-store`. **Errors** — `NOT_FOUND` 404 for an unknown or malformed id.

### 3.7 Orders

Shared vocabulary. **Size** ∈ `250g`, `500g`. **Grind** ∈ `whole`, `phin`, `pour-over`, `espresso`; text labels "Whole bean", "Phin", "Pour-over", "Espresso". A line's `variant` text is `<250 g|500 g> · <grind label>` (`500 g · Pour-over`). Bags of stock: a 250 g bag takes 1, a 500 g bag takes 2. Order status labels: `new` "New", `roasting` "Packing", `out` "Out for delivery", `delivered` "Delivered", `cancelled` "Cancelled".

#### `POST /v1/orders` — place an order

**Purpose** — a customer orders what is in the bag, cash on delivery. **Traces to** — ORDERS-001, ORDERS-003 (the call behind `placeOrder`), SITE-007. **Auth** — public. Rate limit: 30 requests per 10 minutes per client address across `POST /v1/orders` and `POST /v1/subscriptions` (best effort, in memory, per instance) → `429`.

```json
{
  "name": "Lan", "phone": "0901 234 567", "address": "12 Lý Chính Thắng", "district": "Quận 3",
  "note": "Please call before coming up.", "website": "",
  "lines": [
    { "bean_id": "cau-dat-bourbon", "size": "500g", "grind": "phin", "quantity": 1 },
    { "bean_id": "dak-lak-phin-blend", "size": "250g", "grind": "phin", "quantity": 2 }
  ]
}
```

| Field | Type | Required | Constraints |
|---|---|---|---|
| `name` | string | yes | 1–80 |
| `phone` | string | yes | after removing spaces, dots, hyphens and one leading `+`, 9–11 digits and nothing else; **stored as typed** (trimmed) |
| `address` | string | yes | 1–200 |
| `district` | string | yes | exactly one entry of `shop.districts`, compared as written (no case or accent folding) |
| `note` | string | no, `""` | ≤ 500 |
| `website` | string | no | the honeypot, §2.5 rule 6 |
| `lines` | array | yes | 1–20 items |
| `lines[].bean_id` | string | yes | a bean id |
| `lines[].size` | enum | yes | `250g`, `500g` |
| `lines[].grind` | enum | yes | the four grinds |
| `lines[].quantity` | integer | yes | 1–10 |

The request carries **no price, name, fee or total**; any such key is an undefined field → `MALFORMED_REQUEST`. The server reads every price itself (ORDERS-001.4).

**Server rules, in order** — (1) structural and field validation, all problems returned together; (2) per bean, the sum of `quantity` over its lines is at most 10, else `VALIDATION_FAILED` on `lines` / `BAG_LIMIT_EXCEEDED`, message "You can order up to 10 bags of <name> at a time; for more, message us on Zalo." (a bean that does not exist is left to rule 4); (3) district is served, else `VALIDATION_FAILED` on `district` / `DISTRICT_NOT_SERVED`, message "We do not deliver to that district."; (4) then, in one transaction, in line order, the first failing line decides: bean missing → `BEAN_UNAVAILABLE` "A bean in your bag is no longer available."; bean `draft` → `BEAN_UNAVAILABLE` "<name> is no longer available."; stock 0 → `OUT_OF_STOCK` "<name> is sold out." (`count` 0); stock below what the bean's lines need in total → `OUT_OF_STOCK` "Only N × 250 g of <name> are left." (`count` N).

**The transaction** (all or nothing, ORDERS-001.8): read `shop`; `SELECT … FOR UPDATE` the order's distinct beans in `id` order; check status and stock; `UPDATE products SET stock = stock - $n WHERE id = $1 AND stock >= $n` (zero rows → `OUT_OF_STOCK`, so the last bag goes to exactly one of two simultaneous customers and stock never goes below 0); `pg_advisory_xact_lock` with the fixed key for orders; `id = 'hm-' || (max(order_number) + 1)` (at least `hm-1001`, so after `hm-1048` the next is `hm-1049`; four or more digits, never reused, a failed order consumes none); insert `orders` (status `new`, payment `cod`, `placed` Vietnam time to the minute, `source` `owner`, `summary` built as in §3.4) and one `order_lines` row per line holding a copy of the bean's `name`, `variant`, `qty`, unit `price` (250 g price or 500 g price), `image` and `bags_250`. `subtotal` = Σ price × quantity; `delivery_fee` = `shop.delivery_fee`, or `0` when `subtotal ≥ shop.free_over` (499 999 pays the fee, 500 000 does not); `total = subtotal + delivery_fee`.

**Success** — `201`, `Location: /v1/order-confirmations/hm-1049`, body the confirmation (3.7 below), so the page can show the server's total without a second request:

```json
{ "id": "hm-1049", "placed": "2026-11-30T09:12", "status": "new", "district": "Quận 3",
  "items": [ { "id": "cau-dat-bourbon", "name": "Cầu Đất Bourbon", "variant": "500 g · Phin", "qty": 1, "price": 330000, "image": "/images/products-cau-dat-bourbon.jpg" } ],
  "subtotal": 550000, "delivery_fee": 0, "total": 550000, "payment": "cod" }
```

| Code | HTTP | Trigger |
|---|---|---|
| `VALIDATION_FAILED` | 400 | Rules 1–3 (a required field empty or only spaces, phone malformed, quantity outside 1–10 or not whole, unknown size/grind, empty `lines` or over 20, over 10 bags of one bean, district not served, honeypot filled). Details name the field (`name`, `phone`, `lines[1].quantity`, …) |
| `BEAN_UNAVAILABLE` | 409 | Rule 4: draft or missing bean. Detail `field` = `lines[i].bean_id` |
| `OUT_OF_STOCK` | 409 | Rule 4: sold out or too few bags. Detail `count` = bags of 250 g left |
| `RATE_LIMITED` | 429 | Over the limit above |

**Notes** — a refusal changes nothing (not stock, not the bag). Not idempotent (§2.6). The owner's inbox notice is sent by the browser after the 201 (ORDERS-003.4); nothing in this service sends mail or calls Agent Team.

#### `GET /v1/order-confirmations/{id}` — the public page of one order

**Purpose** — the page `/order/:id` by its number. **Traces to** — ORDERS-002, SITE-008. **Auth** — public, **whoever asks, signed in or not**: the answer has no private field (the management read of one order, with them, is `GET /v1/orders/{id}`). The id is matched ignoring case (`HM-1048` finds `hm-1048`).

**Success** — `200` the confirmation object above: `id`, `placed`, `status`, `district`, `items`, `subtotal`, `delivery_fee`, `total`, `payment`. **It never contains `customer`, `phone`, `address` or `note`** (the query selects named columns, never `SELECT *`). **Errors** — `NOT_FOUND` 404 for an unknown number, message "We could not find that order." Rate limit 120 requests a minute per client address → `RATE_LIMITED`.

#### `PATCH /v1/orders/{id}/status` — move an order along or cancel it

**Purpose** — record packing, out for delivery, delivered, or cancelled. **Traces to** — ORDERS-006. **Auth** — session.

| Field | Type | Required | Constraints | Description |
|---|---|---|---|---|
| `status` | enum | yes | `new`, `roasting`, `out`, `delivered`, `cancelled` | The status to move to |
| `from_status` | enum | yes | same set | The status the caller's page showed; the change is applied only if the order is still in it |

**Rules** — in one transaction: lock the order row; if its status is not `from_status` → `409 STATUS_CHANGED`; if the move is not in the graph below → `409 INVALID_TRANSITION`; otherwise `UPDATE orders SET status = $new WHERE id = $1 AND status = $from`; when `$new` is `cancelled`, for each line with a `bean_id` and `bags_250 > 0`, `UPDATE products SET stock = stock + bags_250 WHERE id = bean_id` (a deleted bean matches no row, which is correct). The returned bags are exactly what the line took (a 500 g bag returns 2; a monthly line that took less returns less). Stock is returned once because a cancelled order cannot move again.

| From → To | Allowed |
|---|---|
| `new` → `roasting` → `out` → `delivered` | yes, one step at a time |
| `new`, `roasting` or `out` → `cancelled` | yes |
| anything else, including to the same status, from `delivered` or `cancelled`, and skipping a step | no |

**Success** — `200` the full management order record (§3.4 `orders` shape, with private fields).

| Code | HTTP | Trigger |
|---|---|---|
| `VALIDATION_FAILED` | 400 | `status` or `from_status` missing or not one of the five |
| `NOT_FOUND` | 404 | No such order, message "This order no longer exists." |
| `STATUS_CHANGED` | 409 | Another person moved it first. Message "This order was changed by someone else. Reload to see its status." Nothing changes |
| `INVALID_TRANSITION` | 409 | The move is not allowed. Message "An order cannot move from <A> to <B>." with the two labels as shown on screen (`New`, `Packing`, `Out for delivery`, `Delivered`, `Cancelled`) |

**Notes** — the customer's confirmation, the list badge and the New count follow on the next read. Repeating a successful call returns `409` (the order is no longer in `from_status`), which is what makes a double cancel safe.

### 3.8 Monthly deliveries

#### `POST /v1/subscriptions` — ask for a monthly delivery

**Purpose** — a standing request, no payment, no stock taken. **Traces to** — ORDERS-004, SITE-009. **Auth** — public, same rate limit as `POST /v1/orders`.

| Field | Type | Required | Constraints |
|---|---|---|---|
| `name`, `phone`, `address`, `district` | string | yes | as in `POST /v1/orders` |
| `website` | string | no | honeypot |
| `bean_id` | string or `null` | yes (the key must be present) | an On-sale bean; `null` = the roaster's choice |
| `size` | enum | yes | `250g`, `500g` |
| `grind` | enum | yes | the four grinds |
| `bags` | integer | yes | 1–6 |

No `monthly` or any price is accepted (undefined field → `MALFORMED_REQUEST`).

**Price rule** — `bag_price`: the bean's price for the size; for the roaster's choice the mean of that size's price over **all** On-sale beans (sold-out ones included), rounded to the nearest 1 000 ₫, halves up: `((2·S + 1000·n) div (2000·n))·1000` with `S` the sum and `n` the count. `full = bag_price × bags`. `monthly = ((2·full·(100 − d) + 100000) div 200000)·1000` with `d` = `shop.sub_discount` (exact integer arithmetic). Examples: 2 bags at 175 000 with 10 % → 315 000; roaster's choice, mean 190 200 → bag price 190 000, 2 bags with 10 % → 342 000; at 0 % the monthly price is `full`.

**Success** — `201`, `Location: /v1/subscriptions/s-207` (not readable by the public; the header is informational), body `{ "id": "s-207", "monthly": 315000, "status": "active", "started": "2026-11-30" }`. `started` is today in Vietnam time. Stock is not read for update or changed.

| Code | HTTP | Trigger |
|---|---|---|
| `VALIDATION_FAILED` | 400 | Field rules, `bags` outside 1–6 (message names Bags), unknown size/grind, malformed phone, district not served ("We do not deliver to that district."), honeypot |
| `BEAN_UNAVAILABLE` | 409 | The bean is a draft, missing, or has 0 bags: "<name> is not available for monthly delivery." (name unknown: "That bean is not available for monthly delivery."); also the roaster's choice when no bean is on sale |
| `RATE_LIMITED` | 429 | Over the limit |

#### `PATCH /v1/subscriptions/{id}/status` — pause, resume or stop

**Purpose** — record what the customer asked by phone or Zalo. **Traces to** — ORDERS-007. **Auth** — session. Body `{ "status": "active" | "paused" | "cancelled" }` — the only field; bean, size, grind and bags cannot be changed (any other key → `MALFORMED_REQUEST`).

**Rules** — lock the row. Current `cancelled` → `409 INVALID_TRANSITION`, message "A cancelled monthly delivery cannot be changed." (even for a request to set `cancelled`). Otherwise `active ↔ paused` and `active`/`paused` → `cancelled` are allowed; setting the status it already has is a `200` no-change. **Success** — `200` the management record (§3.4 `subscriptions` shape with private fields). The change takes effect at the next run (§4); orders already made stay.

| Code | HTTP | Trigger |
|---|---|---|
| `VALIDATION_FAILED` | 400 | `status` missing or not one of the three |
| `NOT_FOUND` | 404 | No such delivery |
| `INVALID_TRANSITION` | 409 | Leaving `cancelled` |

### 3.9 `GET /v1/overview` — the figures

**Purpose** — everything the management Overview and the menu badge need, in one request (ORDERS-008.3, AC-18). **Traces to** — ORDERS-008. **Auth** — session. No parameters (any → `MALFORMED_REQUEST`).

```json
{ "new_orders": 3, "cash_to_collect": 980000, "beans_on_sale": 9, "beans_sold_out": 1, "active_subscriptions": 2,
  "low_stock": [ { "id": "colombia-huila", "name": "Colombia Huila", "stock": 0 }, { "id": "son-la-natural", "name": "Sơn La Natural", "stock": 3 } ] }
```

| Field | Type | Description |
|---|---|---|
| `new_orders` | integer | Orders with status `new`; the same number is the badge on the Orders menu entry |
| `cash_to_collect` | integer | Sum of `total` of orders with status `out` |
| `beans_on_sale` | integer | Beans with status `live` |
| `beans_sold_out` | integer | Live beans with `stock = 0` |
| `active_subscriptions` | integer | Deliveries with status `active` |
| `low_stock` | array | Live beans with `stock < 15` (a bean with exactly 15 is not listed, 14 is), fewest bags first then `seq`; at most 50; drafts never |

**Errors** — none beyond the common ones. The five newest orders panel is the ordinary `GET /v1/orders?sort=-placed&limit=5`.

### 3.10 Traceability

Every SRS requirement that reads or writes data maps to at least one endpoint; every endpoint traces back; presentation-only requirements are named.

| Requirement | Endpoint(s) | Note |
|---|---|---|
| DATA-001 | seed migration (ERD §8) + §3.4 reads | The seed is not an endpoint |
| DATA-002, DATA-003, DATA-004 | §3.4 | |
| DATA-005 | §3.4 (public rules), §3.7 `GET /v1/order-confirmations/{id}` | |
| DATA-006 | §3.4 | Front-end only: the hooks call §3.4; no endpoint of its own |
| AUTH-001, AUTH-002, AUTH-003 | §3.2; the rules apply to every route (§2.1, §2.2) | |
| AUTH-004, AUTH-005, AUTH-006 | §3.3 | |
| ADMIN-001, 002, 003, 004 | §3.5 | |
| ADMIN-005 | §3.6 | |
| ADMIN-006 | §3.5, §3.6 | Screens' saving states are front-end; the contract is the error shape of §2.3 |
| ORDERS-001 | §3.7 `POST /v1/orders` | |
| ORDERS-002 | §3.7 `GET /v1/order-confirmations/{id}` | |
| ORDERS-003 | §3.7 `POST /v1/orders` | The inbox notice and button states are browser-side; no endpoint |
| ORDERS-004 | §3.8 `POST /v1/subscriptions` | The inbox notice is browser-side |
| ORDERS-005 | §3.4 (`orders`), §3.7 | |
| ORDERS-006 | §3.7 `PATCH /v1/orders/{id}/status` | |
| ORDERS-007 | §3.4 (`subscriptions`), §3.8 `PATCH …/status` | |
| ORDERS-008 | §3.9 | |
| ORDERS-009 | §4 (no endpoint: nobody starts it by hand) | |
| SITE-001, 003, 004, 005, 010, 011 | §3.4 reads only | Presentation, filters in the address and the bag are browser-side |
| SITE-002, SITE-006 | none | Presentation and the browser's bag (`localStorage`) only |
| SITE-007, SITE-008, SITE-009 | §3.7, §3.8 | The screens of ORDERS-001/002/004 |
| SITE-011 message form | none | Goes through `src/site.ts` to Agent Team, browser-side (§5) |
| SITE-012 | §3.2–3.9 | The management screens call the endpoints named in ADMIN, AUTH and ORDERS |

## 4. Asynchronous work

| Name | Trigger | Payload | Retry | Backoff | Dead letter | Idempotent |
|---|---|---|---|---|---|---|
| Monthly run (ORDERS-009) | At start-up, and every day at 06:00 `Asia/Ho_Chi_Minh` (a goroutine sleeping to the next 06:00; no cron container) | none: reads `subscriptions`, `shop`, `products` | A delivery that fails is logged and tried again by the **next daily check**; a failure never stops the others | none within a run; next try = next day | none; the log line holds the delivery id and `request_id`-style run id | **Yes**: one order per delivery per calendar month, enforced by `uq_orders_subscription_period` with `INSERT … ON CONFLICT DO NOTHING`, and a Postgres advisory lock so two instances cannot both run it |

**What a run does** (all dates Vietnam time). `ship = shop.sub_ship_day`. If today's day-of-month is below `ship`, it does nothing. Otherwise for every delivery with `status = 'active'` and `started < <this month>-<ship>` (strictly before the ship day of this month) and no order with `period = <first of this month>`, in its own transaction: lock the delivery row and recheck it is still `active`; take the order number as in §3.7; insert an order — `status new`, `payment cod`, `customer`, `phone`, `district`, `address` of the delivery, `note` "Monthly delivery <id>", `delivery_fee 0`, `subtotal = total = monthly`, `subscription_id`, `period`, `placed` now, `source` `owner`, `summary` `<bags> × <bean name or Roaster's choice> (<size text> · <grind label> · monthly)` — and one line: bean name (or "Roaster's choice"), `variant` `<bags> × <250 g|500 g> · <grind label> · monthly`, `qty 1`, `price = monthly`, bean picture (`""` for the roaster's choice), `bean_id` (NULL for the roaster's choice), and `bags_250`; then for a named bean `UPDATE products SET stock = stock - $taken WHERE id = $1`, with `taken = min(stock, bags × (1 or 2))`, so stock never goes below 0, the order is made even when stock is short, and `bags_250 = taken` is what a cancel returns. A roaster's-choice delivery takes no stock. The delivery's stored `monthly` is used; later changes of the discount do not touch it. A run that was missed (service down on the ship day) is made up by the check at the next start-up or 06:00 in the same month.

A run is not an HTTP endpoint and cannot be started by a caller.

## 5. External integrations

| System | Purpose | Protocol | Timeout | Retry | On failure | Secrets |
|---|---|---|---|---|---|---|
| PostgreSQL 16 | all data | SQL (pgx stdlib), pooled | pool wait and per-request context: 5 s for reads, 10 s for writes, 30 s for `POST /v1/uploads`; start-up waits up to 30 s | none inside a request (a retried write may duplicate); the pool reconnects | the caller sees `503 UNAVAILABLE` for a refused connection or a timeout, `500 INTERNAL` for a failed query; nothing is shown as saved | `DATABASE_URL` (injected by the runtime) |
| Agent Team site inbox | owner's notices of orders, monthly deliveries and contact-form messages | **Called by the browser** through `src/site.ts` (`sendEnquiry`), not by this service | the browser's own | none | An order or monthly delivery stays saved and the customer still lands on the order page / confirmation (ORDERS-003 AC-7, ORDERS-004 AC-16). A contact message that cannot be sent shows the contact form's own failure state | none in this service (the key is in `site.json`) |
| Payment provider | — | none: cash on delivery is the only method, `payment` is always `cod` | — | — | — | none |
| Zalo, phone, map | presentation links (`https://zalo.me/0912345678`, `tel:`, a map embed) | opened by the visitor's browser | — | — | The link simply does not open; no server call | none |

No webhook, OAuth redirect or provider callback exists, so there is nothing to register at a provider and no `request_setup` step. The only secrets are the three of §2.2: `ADMIN_INITIAL_PASSWORD`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.

## 6. Non-functional targets

| Aspect | Target |
|---|---|
| p95 latency (read) | A filtered page over 1 000 records within 500 ms with 20 concurrent requests (DATA NFR) |
| p95 latency (write) | A save of one record within 1 s; placing an order within 1 s with 10 at a time (ORDERS NFR); a 5 MB upload completes within 10 s at 5 Mbps |
| Availability | One instance; `GET /healthz` for liveness; shutdown drains for 10 s |
| Rate limit | Sign-in: 5 failures per email and 20 per address per 15 minutes (database-backed, §3.2). Public writes: 30 per 10 minutes per address (in memory). Confirmation reads: 120 per minute per address. Uploads: 30 per minute per account. In-memory limits are best effort per instance and cover abuse only; the sign-in limits are the security ones |
| Payload cap | JSON bodies 64 KiB (`413` above); array lengths and string lengths per field as in §3; multipart upload 6 MiB with a 5 MiB file |
| Timeout (inbound) | `ReadHeaderTimeout` 5 s, `IdleTimeout` 60 s; per-request context 5 s reads / 10 s writes / 30 s uploads; a deadline that fires answers `503 UNAVAILABLE` |

## 7. Observability

- One structured log line per request: `request_id`, method, route pattern (not the raw path with ids), status, duration in ms, account id when signed in, client address. Errors add the internal cause under the same `request_id`.
- Metrics per route pattern: request count, error count by `code`, duration histogram; plus the count of monthly-run orders made and failed.
- Never logged or returned: passwords, hashes, session tokens or cookie values, request bodies, and customers' name, phone, address or note (a failed order logs the field names that failed, not their values). `login_attempts` rows hold the email and address because the rate limit needs them and are purged after 15 minutes.

## 8. Contract evolution

This is the first version of the contract; everything here is new (additive to the code that exists, which has no API yet). What changes later is judged by the conventions: new optional fields, new endpoints and new error or detail codes are additive; the clients are specified to ignore an unknown detail code and an unknown response field. A new enum value (a payment method, a status, a grind) is **breaking** unless the client was written to ignore it, so it needs a migration, as the ERD says.

**Departures from the conventions and from earlier documents, and why**

| Departure | Reason |
|---|---|
| `VALIDATION_FAILED` is 400, not 422 | The SRS fixes 400 for every invalid-input case and the tests assert it |
| Lists answer `{items, total, page, limit}` with offset paging, and a limit over 100 is reduced to 100 | `useCollection` and DATA-002 are built on it; lists are small. The one clamp in the project |
| Collections are named as the data names them (`products`, `categories`, `faqs`, `shop`, …) and keep `schema.json` keys (`q`, `a`, `price_500`) | The data layer and the seed depend on them |
| Money and counts are JSON numbers, not strings | Whole đồng below 1 000 000 000 stay exact; `schema.json` types them as numbers |
| Error body is `{"error":{code,message,details,request_id}}`, replacing the flat `{"error":"message"}` of `overview.md` §3 | The conventions require a machine-readable code; the human text is `error.message`. `overview.md` §3 is amended in the same PR. The front end's data layer reads `error.message` |
| No `Idempotency-Key` | The ERD has no table for it; see §2.6 and §9 |
| `PATCH /v1/shop/hat-moc` (not `PUT`) | Partial update is the convention; the SRS's `PUT` names the operation |
| A wrong-shape path id is `404`, not `400` | The path is "no such record" and must not describe which shapes exist |

| Change | Additive or breaking | Migration path |
|---|---|---|
| This document (first release of `/v1`) | additive | none |
| Customer order history, payment methods, a `Idempotency-Key` store | additive endpoints / a new table | an ERD change first |

## 9. Open questions

| Question | Owner | Blocking |
|---|---|---|
| A customer whose order request times out and who presses "Place order" again can create two orders, because nothing on the server recognises a repeat. An `Idempotency-Key` header plus a small `idempotency_keys` table would remove it. Worth adding before launch? | stakeholder (via PM) | no |
| The seed's `products` records carry a `_picture` key (`"stand-in"`) that is in neither `schema.json` nor the ERD, so it is not stored or returned. Should it be kept? It reads as a design note | stakeholder (via PM) | no |
| Prices and stock have upper bounds (1 000 000 000 ₫, 1 000 000 bags) that the SRS does not state; they keep numbers exact in the browser and stop a typo from making a 9-figure order total. Acceptable? | stakeholder (via PM) | no |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` give the owner a starting admin to test with. If the owner prefers to add admins only through "Admin accounts", leave them empty: the pair is then skipped | stakeholder | no |
