# Database Design (ERD) — Hạt Mộc Roastery

Engine: PostgreSQL 16
Last updated: 2026-11-30
Source requirements: `docs/data/SRS.md`, `docs/auth/SRS.md`, `docs/admin/SRS.md`, `docs/orders/SRS.md`, `docs/site/SRS.md`; field list in `code/frontend/src/data/schema.json`; stack and decisions in `docs/architecture/overview.md`.

## 1. Overview

The schema stores the eight site collections of `schema.json` (origins, beans, reviews, team, questions, the one shop-terms record, monthly deliveries, orders) plus an order's lines, and the sign-in machinery (accounts, sessions, failed attempts) and uploaded pictures. Customers have no accounts, so there is no customer table: a customer's name, phone and address are copied onto each order and monthly delivery.

Aggregate roots: `orders` (owns `order_lines`), `products`, `subscriptions`, `accounts` (owns `sessions`). Kept out of the database on purpose: the owner's site inbox (browser-side, `src/site.ts`), the bag (browser), words and colours (`content.json`, `theme.css`).

**Two deliberate departures from earlier text, recorded so nobody reads them as drift:**

1. `overview.md` §10 says an order's `items` are stored as `jsonb`. This ERD stores them as rows in `order_lines`. Reason: cancelling an order must return exactly the bags it took to the bean it took them from (ORDERS-006, ORDERS-009 AC-12/13 — a monthly order may take fewer bags than it is worth), and a row has a typed bag count and a bean id where a blob would be parsed by every reader. The API still returns `items` (`id, name, variant, qty, price, image`) built from the rows, so DATA-001 behaviour 2 holds. `overview.md` §10 is amended in the same PR.
2. Content records keep the JSON's text ids (`cau-dat-bourbon`, `hm-1048`, `s-201`) as primary keys instead of `uuid`. Reason: the id is the public API contract and URL (`/shop/cau-dat-bourbon`, `/order/hm-1048`), the SRS says a bean's id never changes (ADMIN-001.4), and the seed must round-trip it unchanged (DATA-001). Everything that is not a site record (accounts, sessions, login attempts, uploads) uses `uuid`.

Project key policy: **site records = immutable text id; everything else = `uuid` default `gen_random_uuid()`.**

## 2. Diagram

```mermaid
erDiagram
    categories ||--o{ products : "groups"
    products |o--o{ reviews : "reviewed in"
    products |o--o{ subscriptions : "chosen for"
    subscriptions |o--o{ orders : "generates monthly"
    orders ||--|{ order_lines : "contains"
    products |o..o{ order_lines : "copied from, no FK"
    accounts ||--o{ sessions : "holds"
    accounts ||--o{ uploads : "uploads"

    categories {
        text id PK
        text name
        text region
        text line
        text image
    }
    products {
        text id PK
        text category_id FK
        text name
        text roast
        text process
        bigint price
        bigint price_500
        date roast_date
        integer stock
        text status
    }
    reviews {
        text id PK
        text product_id FK
        text name
        smallint rating
        text text
    }
    subscriptions {
        text id PK
        text bean_id FK
        text customer
        text size
        text grind
        smallint bags
        bigint monthly
        date started
        text status
    }
    orders {
        text id PK
        integer order_number UK
        text subscription_id FK
        date period
        text placed
        text status
        text customer
        bigint subtotal
        bigint delivery_fee
        bigint total
    }
    order_lines {
        text order_id PK
        smallint position PK
        text bean_id
        text name
        text variant
        integer qty
        bigint price
        integer bags_250
    }
    shop {
        text id PK
        bigint delivery_fee
        bigint free_over
        smallint sub_discount
        smallint sub_ship_day
    }
    team {
        text id PK
        text name
        text role
        smallint since
    }
    faqs {
        text id PK
        text question
        text answer
    }
    accounts {
        uuid id PK
        text email UK
        text role
        text status
        text password_hash
    }
    sessions {
        uuid id PK
        uuid account_id FK
        bytea token_hash UK
        timestamptz expires_at
    }
    login_attempts {
        uuid id PK
        text email
        inet ip
        timestamptz attempted_at
    }
    uploads {
        uuid id PK
        uuid uploaded_by FK
        text content_type
        bytea data
    }
```

Cardinality: `||` exactly one, `o|` zero or one, `}o` zero or many, `}|` one or many. `shop`, `team`, `faqs` and `login_attempts` stand alone by design (no relationships). The dotted line `products … order_lines` is a copy of the bean's id kept as plain text, not a foreign key (§3.9).

## 3. Entities

### 3.0 Conventions that apply to every table below

- **API field names ≠ column names in five places.** The API serves `schema.json` keys; the single mapping per collection lives in the backend. Mapping: `products.category` ↔ `category_id`; `products._invented` ↔ `invented`; `reviews.product` ↔ `product_id`; `subscriptions.bean` ↔ `bean_id` (empty text ↔ `NULL`); `faqs.q`/`a` ↔ `question`/`answer`; `orders.items` ↔ rows of `order_lines`. Every other key is the column name (`price_500`, `roast_date`, `delivery_fee`, `_source` ↔ `source`).
- **Every site-record table** carries `seq bigint GENERATED ALWAYS AS IDENTITY` with a unique index — the "seed's order, new records after it" order of DATA-002.3 — plus `source text NOT NULL DEFAULT 'owner'` with `CHECK (source ~ '^(owner|assumed|web:.+)$')` (the `_source` field; records the owner adds get `owner`), plus `created_at` and `updated_at` (`timestamptz NOT NULL DEFAULT now()`, UTC). These are listed once here and in each table's column list as "Common".
- **Text columns that are optional in the form** are `NOT NULL DEFAULT ''`: "not set" and "empty" mean the same thing to every reader. The few nullable columns are listed per table with a reason.
- **Length limits** from the SRS are `CHECK (char_length(col) <= n)` constraints named `ck_{table}_{col}_len`; they back the application's validation and are not repeated in every table row below beyond the limit.
- **Search** (DATA-003) ignores case and accents using the `unaccent` extension (`CREATE EXTENSION IF NOT EXISTS unaccent`, a trusted extension in PostgreSQL 16, so no superuser is needed). `unaccent` maps `đ`/`Đ` to `d`/`D`; the data story's DB test must assert `dak` finds `Đắk Lắk`. Searched collections are small (see §6), so search is a sequential scan, not an index.
- `ON UPDATE` is `NO ACTION` on every foreign key: no key is ever changed.

Source column shorthand in the tables: **Common** = `seq`, `source`, `created_at`, `updated_at` as described above.

### 3.1 `categories` (origins)

**Purpose** — an origin beans are grouped under (filter, footer list, home mosaic). **Traces to** — DATA-001, ADMIN-002, SITE-001.6, SITE-004.

| Column | Type | Null | Default | Unique | Description |
|---|---|---|---|---|---|
| `id` | `text` | no | — | PK | Slug (`cau-dat`); `CHECK (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$')`. Made from the name on create; never changes |
| `name` | `text` | no | — | | 1–80 characters |
| `region` | `text` | no | `''` | | e.g. "Minas Gerais" |
| `line` | `text` | no | `''` | | One line about the origin |
| `image` | `text` | no | `''` | | Picture address (`/images/…` or an upload's address) |
| Common | | | | | `seq` unique |

**Nullable columns** — none.

**Foreign keys** — none.

**Constraints** — `ck_categories_id_slug`, `ck_categories_name_len` (1–80), `ck_categories_source`.

**Indexes**

| Name | Columns | Type | Query it serves |
|---|---|---|---|
| `uq_categories_seq` | `seq` | unique btree | Default order of the origin list, footer and filter |

**Lifecycle** — hard delete by an owner or admin, only when no bean uses it (`products.category_id` is `RESTRICT`, so the database refuses even if the application's count check is raced).

### 3.2 `products` (beans)

**Purpose** — a bean on sale or in draft, with both bag prices, roast date and bags left. **Traces to** — DATA-001..005, ADMIN-001, ORDERS-001/004/008, SITE-004/005.

| Column | Type | Null | Default | Unique | Description |
|---|---|---|---|---|---|
| `id` | `text` | no | — | PK | Slug from the name; `-2`, `-3` appended when taken (ADMIN-001 AC-17); never changes. Same slug check as `categories` |
| `name` | `text` | no | — | | 1–120 characters |
| `category_id` | `text` | no | — | | The origin |
| `roast` | `text` | no | — | | `light`, `medium`, `dark` |
| `process` | `text` | no | `''` | | `''` (not given), `washed`, `natural`, `honey` |
| `price` | `bigint` | no | — | | 250 g bag, whole đồng, ≥ 0 |
| `price_500` | `bigint` | no | — | | 500 g bag, whole đồng, ≥ 0 |
| `roast_date` | `date` | yes | `NULL` | | Roast date; the API writes it as `2026-11-27` and returns `''` when `NULL` |
| `stock` | `integer` | no | `0` | | Bags left, counted in 250 g bags (a 500 g bag takes 2); ≥ 0 |
| `status` | `text` | no | `'draft'` | | `draft`, `live` |
| `fact` | `text` | no | `''` | | One line under the name; ≤ 2000 |
| `description` | `text` | no | `''` | | About this bean; ≤ 2000 |
| `recipe` | `text` | no | `''` | | How we brew it; ≤ 2000 |
| `notes` | `text[]` | no | `'{}'` | | Flavour notes; ≤ 12 entries |
| `brew` | `text[]` | no | `'{}'` | | "Best for" tags; ≤ 12 entries |
| `altitude`, `variety`, `producer` | `text` | no | `''` | | ≤ 120 each |
| `image`, `image_back`, `image_detail` | `text` | no | `''` | | Three picture addresses |
| `invented` | `text[]` | no | `'{}'` | | The hidden `_invented` field, returned as the JSON had it |
| Common | | | | | `seq` unique |

**Nullable columns** — `roast_date`: a bean whose batch date is unknown is a legitimate state, and an empty string is not a date (ADMIN-001 data table: "Roasted on, if given").

**Foreign keys**

| Column | References | On delete | On update | Why |
|---|---|---|---|---|
| `category_id` | `categories(id)` | RESTRICT | NO ACTION | An origin with beans must not be deletable (ADMIN-002.4) |

**Constraints** — `ck_products_roast` (in light/medium/dark), `ck_products_process`, `ck_products_status`, `ck_products_price_nonneg`, `ck_products_price_500_nonneg`, `ck_products_stock_nonneg` (stock never below 0, DATA NFR Integrity), `ck_products_name_len`, `ck_products_notes_len` (`cardinality(notes) <= 12`), `ck_products_brew_len`, text length checks, `ck_products_source`.

**Indexes**

| Name | Columns | Type | Query it serves |
|---|---|---|---|
| `uq_products_seq` | `seq` | unique btree | Default order of every list |
| `idx_products_category_id` | `category_id` | btree | Origin filter (`category=a&category=b`), "origin has N beans" delete check, origin tag join |
| `idx_products_status_roast_date` | `status, roast_date DESC` | btree | Public lists: `status = 'live'` sorted by freshest roast (home "Roasted this week", `/shop` default sort) |

**Lifecycle** — hard delete, refused while a review or monthly delivery refers to it (`RESTRICT` on both, §3.3 and §3.7). Orders keep their own copy of name, price and picture and do not block it (§3.9). Edits are partial `UPDATE`s of only the changed fields; an order changes `stock` only through `UPDATE products SET stock = stock - $n WHERE id = $1 AND stock >= $n` (and `stock = stock + $n` on cancel) inside its own transaction.

### 3.3 `reviews`

**Purpose** — what a customer said about a bean (home, About, bean page). **Traces to** — DATA-001, ADMIN-003, SITE-001.8, SITE-005.7.

| Column | Type | Null | Default | Unique | Description |
|---|---|---|---|---|---|
| `id` | `text` | no | — | PK | `r-01` from the seed; the server makes `r-` + 8 lowercase hex characters for new ones |
| `name` | `text` | no | — | | First name, 1–80 |
| `district` | `text` | no | `''` | | |
| `rating` | `smallint` | yes | `NULL` | | Stars 1–5 |
| `date` | `date` | yes | `NULL` | | Review date; API form `2026-11-27`, `''` when `NULL` |
| `product_id` | `text` | yes | `NULL` | | The bean reviewed |
| `text` | `text` | no | — | | What they said, 1–2000 |
| Common | | | | | `seq` unique |

**Nullable columns** — `rating`: Stars is optional (ADMIN-003.1); 0 would be a sentinel, so unrated is `NULL` and averages skip it. `date`: Date is optional. `product_id`: Bean is optional (a review of the roastery in general).

**Foreign keys**

| Column | References | On delete | On update | Why |
|---|---|---|---|---|
| `product_id` | `products(id)` | RESTRICT | NO ACTION | A bean a review still names cannot be deleted (ADMIN-001.7, AC-14) |

**Constraints** — `ck_reviews_rating_range` (`rating BETWEEN 1 AND 5`), `ck_reviews_name_len`, `ck_reviews_text_len`, `ck_reviews_source`.

**Indexes**

| Name | Columns | Type | Query it serves |
|---|---|---|---|
| `uq_reviews_seq` | `seq` | unique btree | Default order |
| `idx_reviews_product_id` | `product_id` | btree | The bean page's Reviews tab and count; "bean used by N reviews" delete check |

**Lifecycle** — hard delete; nothing refers to a review.

### 3.4 `team`

**Purpose** — a person shown on the About page. **Traces to** — DATA-001, ADMIN-003.2, SITE (About).

| Column | Type | Null | Default | Unique | Description |
|---|---|---|---|---|---|
| `id` | `text` | no | — | PK | `t-roaster` from the seed; `t-` + 8 hex for new |
| `name` | `text` | no | — | | 1–80 |
| `role` | `text` | no | `''` | | |
| `line` | `text` | no | `''` | | What they do |
| `since` | `smallint` | yes | `NULL` | | Year they joined, 1900 up to the current year |
| Common | | | | | `seq` unique |

**Nullable columns** — `since`: optional; a year of 0 would be a sentinel.

**Foreign keys** — none.

**Constraints** — `ck_team_since_range` (`since BETWEEN 1900 AND 2100`; the "not after the current year" rule moves with the calendar, so the application enforces it), `ck_team_name_len`, `ck_team_source`.

**Indexes** — `uq_team_seq` (`seq`, unique): default About-page order.

**Lifecycle** — hard delete; no record refers to it.

### 3.5 `faqs` (questions)

**Purpose** — a question and answer on the Contact page. **Traces to** — DATA-001, ADMIN-003.3.

| Column | Type | Null | Default | Unique | Description |
|---|---|---|---|---|---|
| `id` | `text` | no | — | PK | `f-delivery` from the seed; `f-` + 8 hex for new |
| `question` | `text` | no | — | | 1–2000 (API `q`) |
| `answer` | `text` | no | — | | 1–2000 (API `a`) |
| Common | | | | | `seq` unique |

**Nullable columns** — none. **Foreign keys** — none. **Constraints** — `ck_faqs_question_len`, `ck_faqs_answer_len`, `ck_faqs_source`.

**Indexes** — `uq_faqs_seq` (`seq`, unique): the Contact page lists questions in order.

**Lifecycle** — hard delete.

### 3.6 `shop` (delivery and terms)

**Purpose** — the single record `hat-moc` holding fees, districts and monthly terms. **Traces to** — DATA-001.3/AC-4, ADMIN-004, ORDERS-001/004/009, SITE-001.7.

| Column | Type | Null | Default | Unique | Description |
|---|---|---|---|---|---|
| `id` | `text` | no | — | PK | Always `hat-moc` |
| `delivery_fee` | `bigint` | no | `0` | | Whole đồng, ≥ 0 |
| `free_over` | `bigint` | no | `0` | | Free delivery from this subtotal, ≥ 0 |
| `delivery_days` | `text` | no | `''` | | "1–2 days" |
| `cutoff` | `text` | no | `''` | | ≤ 2000 |
| `districts` | `text[]` | no | — | | Offered districts in order, deduplicated by the application; ≥ 1 entry |
| `cancel_window` | `text` | no | `''` | | ≤ 2000 |
| `sold_out` | `text` | no | `''` | | ≤ 2000 |
| `roast_days` | `text` | no | `''` | | |
| `sub_discount` | `smallint` | no | `0` | | Monthly discount percent, 0–100 |
| `sub_ship_day` | `smallint` | no | `5` | | Day of month 1–28 |
| `sub_rules` | `text` | no | `''` | | ≤ 2000 |
| `founded` | `smallint` | no | — | | Roasting since, 1900–2100 (current-year bound in the application) |
| `kg_per_week` | `numeric(8,2)` | no | `0` | | Kilos a week, ≥ 0; the API returns it as a JSON number |
| `source`, `created_at`, `updated_at` | | | | | As Common (no `seq`: one row) |

**Nullable columns** — none.

**Foreign keys** — none (orders and deliveries copy fee and total at placement; they never reference this row).

**Constraints** — `ck_shop_single_row` (`id = 'hat-moc'`, so a second row is impossible), `ck_shop_fee_nonneg`, `ck_shop_free_over_nonneg`, `ck_shop_districts_nonempty` (`cardinality(districts) >= 1`), `ck_shop_discount_range`, `ck_shop_ship_day_range`, `ck_shop_founded_range`, `ck_shop_kg_nonneg`, `ck_shop_source`.

**Indexes** — none beyond the PK: one row.

**Lifecycle** — created by the seed migration; updated only; never deleted (ADMIN-004 "Create and delete not offered"). Owner-only edits are enforced by the application (`auth`).

### 3.7 `subscriptions` (monthly deliveries)

**Purpose** — a customer's standing monthly request. **Traces to** — DATA-001, ORDERS-004/007/008/009.

| Column | Type | Null | Default | Unique | Description |
|---|---|---|---|---|---|
| `id` | `text` | no | `'s-' \|\| nextval('subscription_number_seq')` | PK | `s-201`…; the sequence is set past the seeded maximum by the seed migration; gaps are acceptable |
| `customer` | `text` | no | — | | 1–80 (private) |
| `phone` | `text` | no | `''` | | As typed, 9–11 digits after stripping (private) |
| `district` | `text` | no | `''` | | One of the shop's districts at request time |
| `address` | `text` | no | `''` | | ≤ 200 (private) |
| `bean_id` | `text` | yes | `NULL` | | The bean; `NULL` = "Roaster's choice" (API shows `''`) |
| `size` | `text` | no | — | | `250g`, `500g` |
| `grind` | `text` | no | — | | `whole`, `phin`, `pour-over`, `espresso` |
| `bags` | `smallint` | no | — | | Bags a month, 1–6 |
| `monthly` | `bigint` | no | — | | Price a month in whole đồng, computed by the server at request time, ≥ 0 |
| `started` | `date` | no | — | | Start date, Vietnam time |
| `status` | `text` | no | `'active'` | | `active`, `paused`, `cancelled` |
| Common | | | | | `seq` unique |

**Nullable columns** — `bean_id`: "Roaster's choice" is a real option with no bean (DATA-001.5).

**Foreign keys**

| Column | References | On delete | On update | Why |
|---|---|---|---|---|
| `bean_id` | `products(id)` | RESTRICT | NO ACTION | A bean a monthly delivery names cannot be deleted (ADMIN-001.7) |

**Constraints** — `ck_subscriptions_size`, `ck_subscriptions_grind`, `ck_subscriptions_status`, `ck_subscriptions_bags_range` (1–6), `ck_subscriptions_monthly_nonneg`, `ck_subscriptions_customer_len`, `ck_subscriptions_source`. The one-way status rule (a cancelled delivery never changes) is an application rule enforced with `UPDATE … WHERE id = $1 AND status <> 'cancelled'`.

**Indexes**

| Name | Columns | Type | Query it serves |
|---|---|---|---|
| `uq_subscriptions_seq` | `seq` | unique btree | Default order of the management list |
| `idx_subscriptions_bean_id` | `bean_id` | btree | "Bean used by N monthly deliveries" delete check |
| `idx_subscriptions_status` | `status` | btree | Overview "active" count; list Status filter; the monthly run's `status = 'active'` scan |

**Lifecycle** — never deleted (ORDERS-007: no Delete); status moves to `cancelled`. Contains personal data (§7).

### 3.8 `orders`

**Purpose** — a cash-on-delivery order, placed by a customer or made by the monthly run, with the prices and fee it was placed at. **Traces to** — DATA-001, ORDERS-001/002/005/006/008/009.

| Column | Type | Null | Default | Unique | Description |
|---|---|---|---|---|---|
| `id` | `text` | no | — | PK | `hm-1048`; `CHECK (id ~ '^hm-[0-9]{4,9}$')` |
| `order_number` | `integer` | no | generated | UK | `GENERATED ALWAYS AS (substring(id from 4)::integer) STORED` — the numeric part, so "highest existing + 1" is an index read and cannot drift from the id |
| `placed` | `text` | no | — | | Vietnam time to the minute as written, `2026-11-30T09:12` |
| `status` | `text` | no | `'new'` | | `new`, `roasting` (shown "Packing"), `out`, `delivered`, `cancelled` |
| `customer` | `text` | no | — | | 1–80 (private) |
| `phone` | `text` | no | — | | As typed (private) |
| `district` | `text` | no | — | | The district chosen |
| `address` | `text` | no | — | | 1–200 (private) |
| `summary` | `text` | no | `''` | | The "Beans" text, one line per order line, built by the server when the order is saved |
| `subtotal` | `bigint` | no | — | | Whole đồng, ≥ 0 |
| `delivery_fee` | `bigint` | no | `0` | | Whole đồng, ≥ 0; the fee in force when placed |
| `total` | `bigint` | no | — | | `subtotal + delivery_fee` |
| `payment` | `text` | no | `'cod'` | | Always `cod` |
| `note` | `text` | no | `''` | | Customer's note ≤ 500 (private) |
| `subscription_id` | `text` | yes | `NULL` | | The monthly delivery that produced this order |
| `period` | `date` | yes | `NULL` | | First day of the Vietnam-time month a monthly order was made for |
| `source`, `created_at`, `updated_at`, `seq` | | | | | As Common |

**Nullable columns** — `subscription_id` and `period`: only orders made by the monthly run have them; an ordinary order has neither, and the two are `NULL` together (`ck_orders_monthly_pair`).

**Foreign keys**

| Column | References | On delete | On update | Why |
|---|---|---|---|---|
| `subscription_id` | `subscriptions(id)` | RESTRICT | NO ACTION | A delivery that already produced orders is never deleted (and none is deletable anyway) |

**Constraints**

- `ck_orders_id_format` — the id pattern above.
- `ck_orders_status` — the five statuses; `ck_orders_payment` — `payment = 'cod'`.
- `ck_orders_total_sum` — `total = subtotal + delivery_fee`: a total can never disagree with its parts.
- `ck_orders_money_nonneg` — all three amounts ≥ 0.
- `ck_orders_placed_format` — `placed ~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$'`. **Deviation from the `timestamptz` convention, by decision:** `overview.md` §4 stores times as written because the JSON field is text that must round-trip (DATA-001) and the owner thinks in Vietnam time; ISO text sorts correctly. Real UTC audit time is `created_at`.
- `ck_orders_monthly_pair` — `(subscription_id IS NULL) = (period IS NULL)`.
- `ck_orders_note_len` (≤ 500), `ck_orders_customer_len`, `ck_orders_address_len`, `ck_orders_source`.
- `uq_orders_subscription_period` — unique `(subscription_id, period) WHERE subscription_id IS NOT NULL`: **a delivery gets at most one order per calendar month** however often the check runs or the service restarts (ORDERS-009.5, AC-3/4). The monthly run inserts with `ON CONFLICT DO NOTHING`.
- Status transitions (New → Packing → Out → Delivered; Cancelled from the first three) are an application rule enforced as a compare-and-set: `UPDATE orders SET status = $new WHERE id = $1 AND status = $expected` (ORDERS-006.6); zero rows updated means "changed by someone else".

**Indexes**

| Name | Columns | Type | Query it serves |
|---|---|---|---|
| `uq_orders_order_number` | `order_number` | unique btree | Next number = `max(order_number) + 1` (under a transaction advisory lock), and the guarantee that numbers are never duplicated (ORDERS-001.9, AC-24) |
| `idx_orders_status_placed` | `status, placed DESC` | btree | Orders list newest first with the Status filter; overview "New orders" count and "Cash to collect" sum (`status = 'out'`); the menu's New count |
| `uq_orders_subscription_period` | `subscription_id, period` partial | unique btree | The monthly run's once-a-month guarantee; "has this delivery an order this month" |
| `uq_orders_seq` | `seq` | unique btree | Default order of the generic read |

**Lifecycle** — never deleted (no endpoint offers it; money and stock history). A cancelled order stays as a record. Contains personal data (§7).

### 3.9 `order_lines`

**Purpose** — the lines of an order, each a frozen copy of the bean's name, size-and-grind text, price and picture at the time of the order. **Traces to** — DATA-001.2, ORDERS-001.10, ORDERS-002.1, ORDERS-006.4, ORDERS-009.3/4, ADMIN-001 AC-16.

| Column | Type | Null | Default | Unique | Description |
|---|---|---|---|---|---|
| `order_id` | `text` | no | — | PK (1/2) | The order |
| `position` | `smallint` | no | — | PK (2/2) | 1-based line position (1–20); keeps the list in the order the customer ordered |
| `bean_id` | `text` | yes | `NULL` | | The bean's id as a plain copy — **not a foreign key** (API `items[].id`). `NULL` for a monthly "Roaster's choice" line (API shows `''`) |
| `name` | `text` | no | — | | Bean name at the time ("Roaster's choice" for that line) |
| `variant` | `text` | no | — | | Size-and-grind text: `500 g · Pour-over`; monthly lines: `2 × 250 g · Phin · monthly` |
| `qty` | `integer` | no | — | | Quantity of the line, 1–10 |
| `price` | `bigint` | no | — | | Unit price in whole đồng, ≥ 0 |
| `image` | `text` | no | `''` | | The bean's picture address at the time; `''` when none |
| `bags_250` | `integer` | no | — | | 250 g bags this line took out of stock (`qty × 1` or `qty × 2`; for a monthly line the bags × size factor; may be less than the order is worth when stock was short, but never negative). Cancelling returns exactly this |

**Nullable columns** — `bean_id`: a "Roaster's choice" monthly line names no bean and takes no stock (ORDERS-009.4).

**Foreign keys**

| Column | References | On delete | On update | Why |
|---|---|---|---|---|
| `order_id` | `orders(id)` | CASCADE | NO ACTION | A line has no meaning without its order; orders are never deleted, so the cascade is never exercised by a user |
| `bean_id` | none | — | — | Deliberately no FK: orders must survive a bean's deletion with their copy intact (ADMIN-001.7, AC-16). On cancel, stock is returned with `UPDATE products SET stock = stock + bags_250 WHERE id = bean_id`; if the bean is gone, zero rows match and that is correct |

**Constraints** — composite PK `(order_id, position)` (a pure child with no identity of its own), `ck_order_lines_position` (1–20), `ck_order_lines_qty` (1–10), `ck_order_lines_price_nonneg`, `ck_order_lines_bags_nonneg`.

**Indexes** — the PK serves "all lines of order X in order" (order page, confirmation, cancel). No index on `bean_id`: nothing queries lines by bean (the delete check deliberately ignores lines).

**Lifecycle** — hard delete only via cascade; in practice never deleted. Lines are written once, in the order's transaction, and never edited (ORDERS scope: no line edits).

### 3.10 `accounts`

**Purpose** — an owner or admin who can sign in. **Traces to** — AUTH-001, AUTH-004/005/006.

| Column | Type | Null | Default | Unique | Description |
|---|---|---|---|---|---|
| `id` | `uuid` | no | `gen_random_uuid()` | PK | Surrogate key (email is mutable business data) |
| `email` | `text` | no | — | UK | Stored trimmed and lower-case; `CHECK (email = lower(btrim(email)))` so ignoring case is a plain unique index |
| `name` | `text` | no | — | | 1–80; shown at the foot of the menu |
| `password_hash` | `text` | no | — | | bcrypt hash; never returned, never logged |
| `role` | `text` | no | — | | `owner`, `admin` |
| `status` | `text` | no | `'active'` | | `active`, `deactivated` |
| `created_at`, `updated_at` | `timestamptz` | no | `now()` | | |

**Nullable columns** — none.

**Foreign keys** — none.

**Constraints** — `uq_accounts_email` (unique), `ck_accounts_email_normal`, `ck_accounts_role`, `ck_accounts_status`, `ck_accounts_name_len`, `uq_accounts_one_owner` (unique index on `role` `WHERE role = 'owner'` — exactly one owner can exist, AUTH Actors), `ck_accounts_owner_active` (`role <> 'owner' OR status = 'active'` — the owner can never be deactivated, AUTH-005.3; the 409 message is the application's).

**Indexes**

| Name | Columns | Type | Query it serves |
|---|---|---|---|
| `uq_accounts_email` | `email` | unique btree | Sign-in lookup by email; "email already has an account" |
| `uq_accounts_one_owner` | `role` partial | unique btree | At most one owner |
| `idx_accounts_status_created_at` | `status, created_at` | btree | `/admin/accounts` list with its Status filter, oldest first with the owner on top (a handful of rows, so this serves the filter, not performance) |

**Lifecycle** — never deleted (AUTH scope: deactivate keeps the record of who it was). The owner row is created on first start from `ADMIN_INITIAL_PASSWORD` with `INSERT … ON CONFLICT (email) DO NOTHING`, so a changed secret never overwrites the hash (AUTH-001 AC-3).

### 3.11 `sessions`

**Purpose** — a signed-in browser, valid 7 days. **Traces to** — AUTH-002/003, AUTH-005.2, AUTH-006.2.

| Column | Type | Null | Default | Unique | Description |
|---|---|---|---|---|---|
| `id` | `uuid` | no | `gen_random_uuid()` | PK | Surrogate key; never leaves the server |
| `account_id` | `uuid` | no | — | | The signed-in account |
| `token_hash` | `bytea` | no | — | UK | SHA-256 of the random cookie token; the token itself is never stored, so a database read cannot be replayed as a cookie |
| `created_at` | `timestamptz` | no | `now()` | | Session start |
| `expires_at` | `timestamptz` | no | — | | `created_at + interval '7 days'` set by the server |

**Nullable columns** — none.

**Foreign keys**

| Column | References | On delete | On update | Why |
|---|---|---|---|---|
| `account_id` | `accounts(id)` | CASCADE | NO ACTION | A session has no meaning without its account (accounts are never deleted, so this is never exercised by a user) |

**Constraints** — `uq_sessions_token_hash`, `ck_sessions_token_len` (`octet_length(token_hash) = 32`), `ck_sessions_expiry` (`expires_at > created_at`).

**Indexes**

| Name | Columns | Type | Query it serves |
|---|---|---|---|
| `uq_sessions_token_hash` | `token_hash` | unique btree | Every management request: cookie → session (`WHERE token_hash = $1 AND expires_at > now()`) |
| `idx_sessions_account_id` | `account_id` | btree | Deactivate / reset password: `DELETE … WHERE account_id = $1` ends all of one account's sessions; sign-out of one browser deletes by `id` and leaves the others (AUTH-002 AC-13) |
| `idx_sessions_expires_at` | `expires_at` | btree | Purge of expired rows (`DELETE … WHERE expires_at < now()`, run at sign-in) |

**Lifecycle** — hard delete: on sign-out, deactivation, password reset, and by the expiry purge. Never soft-deleted.

### 3.12 `login_attempts`

**Purpose** — failed sign-ins, to slow guessing (5 per email, 20 per address, 15 minutes). **Traces to** — AUTH-003.3/4.

| Column | Type | Null | Default | Unique | Description |
|---|---|---|---|---|---|
| `id` | `uuid` | no | `gen_random_uuid()` | PK | Surrogate key |
| `email` | `text` | no | — | | The email tried, trimmed and lower-cased — **including emails with no account**, so the limit never shows which emails exist (AUTH-003 AC-10). No foreign key for the same reason |
| `ip` | `inet` | no | — | | Client address as the proxy reports it |
| `attempted_at` | `timestamptz` | no | `now()` | | When the failure happened |

**Nullable columns** — none. **Foreign keys** — none (see `email`).

**Constraints** — `ck_login_attempts_email_normal` (`email = lower(btrim(email))`). Only failures are recorded; a refusal answered with 429 is **not** recorded, so a locked caller cannot extend their own lock beyond 15 minutes after their last real failure (AUTH-003.3).

**Indexes**

| Name | Columns | Type | Query it serves |
|---|---|---|---|
| `idx_login_attempts_email_attempted_at` | `email, attempted_at DESC` | btree | "Has this email 5 failures within 15 minutes of its latest": read the 5 newest rows for the email and compare the 1st and 5th; `DELETE … WHERE email = $1` on success or password reset |
| `idx_login_attempts_ip_attempted_at` | `ip, attempted_at` | btree | Count of failures from one address in the last 15 minutes (20 limit) |

**Lifecycle** — hard delete: on a successful sign-in (that email's rows), on reset password, and a purge of rows older than 15 minutes at each sign-in.

### 3.13 `uploads`

**Purpose** — an uploaded JPEG, PNG or WebP of a bean or origin, served publicly at `GET /v1/uploads/{id}`. **Traces to** — ADMIN-005.

| Column | Type | Null | Default | Unique | Description |
|---|---|---|---|---|---|
| `id` | `uuid` | no | `gen_random_uuid()` | PK | Server-made name; the picture address stored in `image*` columns is `/api/v1/uploads/<id>` (an unguessable, server-made name — the client's file name is discarded, ADMIN-005 AC-11) |
| `uploaded_by` | `uuid` | no | — | | The account that uploaded it |
| `content_type` | `text` | no | — | | `image/jpeg`, `image/png`, `image/webp`, **sniffed from the content**, not the file name |
| `data` | `bytea` | no | — | | The file, ≤ 5 242 880 bytes. `bytea` deviates from "object storage + key" by decision in `overview.md` §4 (read-only container, no volume, no object store asked for) |
| `size_bytes` | `integer` | no | generated | | `GENERATED ALWAYS AS (octet_length(data)) STORED`, so listing sizes never reads the file |
| `created_at` | `timestamptz` | no | `now()` | | |

**Nullable columns** — none.

**Foreign keys**

| Column | References | On delete | On update | Why |
|---|---|---|---|---|
| `uploaded_by` | `accounts(id)` | RESTRICT | NO ACTION | History of who uploaded; accounts are never deleted |

**Constraints** — `ck_uploads_content_type`, `ck_uploads_size` (`octet_length(data) BETWEEN 1 AND 5242880`: a 5 MB file passes, one byte more is refused, AC-3/4).

**Indexes** — `idx_uploads_uploaded_by` (`uploaded_by`): a foreign key; no current query filters by it, but it keeps the `RESTRICT` check from scanning the table — acceptable at this size. The only read path is the PK. **Rule for Dev: never `SELECT *` from this table; read `data` only in the serve handler.**

**Lifecycle** — never deleted by the application: a replaced picture's file is left in place (ADMIN scope). Growth is bounded by §6.

## 4. Enumerations

| Name | Values | Mechanism | Why |
|---|---|---|---|
| Bean roast | `light`, `medium`, `dark` | `CHECK` | The SRS fixes the three; only a deploy changes them |
| Bean process | `''`, `washed`, `natural`, `honey` | `CHECK` | Same; `''` = not given |
| Bean status | `draft`, `live` | `CHECK` | Same |
| Order status | `new`, `roasting`, `out`, `delivered`, `cancelled` | `CHECK` | The design's five statuses; the transition graph lives in the application (needs the previous value) |
| Payment | `cod` | `CHECK` | Cash on delivery is the only method (owner's answer); a new method is a deploy and a migration |
| Delivery status | `active`, `paused`, `cancelled` | `CHECK` | As above |
| Delivery size | `250g`, `500g` | `CHECK` | Two bag sizes sold |
| Grind | `whole`, `phin`, `pour-over`, `espresso` | `CHECK` | The four brew methods the owner named |
| Account role | `owner`, `admin` | `CHECK` | Two roles |
| Account status | `active`, `deactivated` | `CHECK` | Two states |
| Upload type | `image/jpeg`, `image/png`, `image/webp` | `CHECK` | The accepted kinds |
| Record source | `owner`, `assumed`, `web:<page>` | `CHECK` (regex) | The `_source` convention of the design's data |

No lookup table: the owner never adds a roast, grind or status. No `pg enum`: removing a value rewrites the type.

## 5. Access patterns

| # | Pattern | Frequency | Index used |
|---|---|---|---|
| 1 | Live beans, newest roast first, filtered by roast / origin(s) / process / 250 g price band, paged 9 at a time with a `count(*)` | Every shop view | `idx_products_status_roast_date`, `idx_products_category_id`; other filters are applied to the few remaining rows |
| 2 | Search `q` over name, fact, description, notes, variety, producer ignoring case and accents | Each search | Sequential scan of < 1,000 rows (§6) with `unaccent(lower(…))`; no index by design |
| 3 | One bean by id (public: only if `live`; signed in: any) | Every bean page | PK |
| 4 | Reviews of one bean, and the global average and count | Bean page, home | `idx_reviews_product_id`; the global average is a scan of a few hundred rows |
| 5 | Origins, team, questions, the shop record | Every page load | PK / `seq` indexes; tiny tables |
| 6 | Place an order: read prices and lock beans, decrement stock, take the next number, insert order and lines — one transaction | Several a day | `products` PK, `uq_orders_order_number`; `pg_advisory_xact_lock` serialises numbering |
| 7 | Public confirmation of one order (non-private columns only) | Each order page view | `orders` PK, `order_lines` PK |
| 8 | Orders list for the owner: newest first, Status filter, search, paged | Daily | `idx_orders_status_placed` |
| 9 | Overview: counts by status, sum of `out` totals, on-sale beans and sold-out count, active deliveries, low-stock beans (`status = 'live' AND stock < 15` fewest first) | Each admin visit; one request | `idx_orders_status_placed`, `idx_subscriptions_status`; low stock is a scan of the beans table (tens of rows) |
| 10 | Change order status (compare-and-set) and return stock on cancel | Several a day | `orders` PK, `products` PK |
| 11 | Monthly run: active deliveries started before this month's ship day with no order for this period | Once a day, 06:00 | `idx_subscriptions_status`, `uq_orders_subscription_period` |
| 12 | Session lookup by cookie | Every management request | `uq_sessions_token_hash` |
| 13 | Failed-attempt check by email and by address | Each sign-in | the two `login_attempts` indexes |
| 14 | Serve an upload by id | Each picture view | PK (response should carry `Cache-Control` and an `ETag`; a fresh id per upload makes it immutable) |
| 15 | Delete checks: beans per origin, reviews and deliveries per bean | Admin deletes, rare | `idx_products_category_id`, `idx_reviews_product_id`, `idx_subscriptions_bean_id` |

## 6. Data volume and growth

| Table | Rows at launch | Growth | Retention |
|---|---|---|---|
| `categories` | 5–8 | a few a year | Until deleted |
| `products` | 10–14 | a few a month | Until deleted |
| `reviews` | 14 | tens a year | Until deleted |
| `team`, `faqs` | 4, 9 | a few a year | Until deleted |
| `shop` | 1 | 0 | Permanent |
| `subscriptions` | 6 | tens a year | Kept (cancelled stay) |
| `orders` | 12 | ~1,000–5,000 a year | Kept; see §9 on personal data |
| `order_lines` | 14 | ~1.5 × orders | With the order |
| `accounts` | 1 | a handful | Kept (deactivated, never deleted) |
| `sessions` | 0 | ~tens live at once | Expired rows purged at sign-in |
| `login_attempts` | 0 | ~0 steady state | Older than 15 minutes purged |
| `uploads` | 0 | a few a month, ≤ 5 MB each | Never purged by the application |

No table approaches 10M rows in a year; no partitioning or archival is needed. `uploads` is the only table that grows in bytes: at 20 pictures a month of ~1 MB the database grows ~240 MB a year, acceptable; revisit with object storage if the owner uploads hundreds of originals (`overview.md` §10).

## 7. Integrity, privacy, and security

**Enforced by the database** — stock never below 0 (`CHECK` plus the conditional `UPDATE`); money non-negative and `total = subtotal + delivery_fee`; no duplicate order numbers; at most one monthly order per delivery per month; exactly one shop row and one owner; unique emails; a bean, origin or bean-referencing record cannot be deleted while it is still referenced (`RESTRICT`); enumerated values; an upload is at most 5 MB and of an accepted type; a session token is never stored in the clear.

**Enforced by the application, and why** — price and fee computation (they read other rows and the shop's current terms); the order-status transition graph and the "cancelled delivery is final" rule (they depend on the previous value; made safe against races by compare-and-set `UPDATE … WHERE status = $expected`); "current year" upper bounds on `team.since` and `shop.founded` (the limit moves with the calendar); district membership in `shop.districts`; the 10-bags-per-bean limit across lines; password length (≥ 10) and rate-limit arithmetic; who may read which fields.

**Concurrency** — an order locks the beans it touches (`SELECT … FOR UPDATE` in `id` order, to avoid deadlocks) or relies on the conditional `UPDATE`; the next order number is taken under `pg_advisory_xact_lock` with a fixed key for `orders`, inside the same transaction as the insert, so two simultaneous orders get different numbers (ORDERS-001 AC-24) and a failed order consumes none. The monthly run takes its own advisory lock so two instances cannot both run it.

**Personal data** — `orders.customer`, `phone`, `address`, `note`; `subscriptions.customer`, `phone`, `address`; `login_attempts.email`, `ip`; `accounts.email`, `name`. The read API returns the first two groups only to a signed-in session (DATA-005); the public order page never selects them. `login_attempts` is purged after 15 minutes. No retention rule for customers' data is stated in the SRS — see §9.

**Secrets** — `accounts.password_hash` is a bcrypt hash with a per-password salt (cost ≥ 10); `sessions.token_hash` is SHA-256 of a 32-byte random token. Neither appears in an API response or a log. The owner's initial password comes from the `ADMIN_INITIAL_PASSWORD` environment secret and is never stored in the database in the clear.

**Row-level access** — none in the database; one application role connects, and access control is in the API (`auth`). The seeded beans' `source = 'assumed'` marker is data, not security.

## 8. Migrations

The runner is `internal/migrate` (files embedded, `schema_migrations(version, applied_at)`, advisory lock, one transaction per file). Every file has an `.up.sql` and a `.down.sql`. Schema and data are separate files (conventions). Timestamps below are a suggested order; Dev picks the real ones.

| # | Change | Story | Forward | Backward | Safe on non-empty table |
|---|---|---|---|---|---|
| 1 | `CREATE EXTENSION unaccent`; sequence `subscription_number_seq`; tables `shop`, `categories`, `products`, `reviews`, `team`, `faqs`, `subscriptions`, `orders`, `order_lines` with every constraint and index of §3 | Site data | `…_site_records.up.sql` | `…_site_records.down.sql` drops the tables in reverse dependency order (`order_lines`, `orders`, `subscriptions`, `faqs`, `team`, `reviews`, `products`, `categories`, `shop`) then the sequence; leaves the extension | Creating tables: yes (they do not exist). Down: destroys all site data — acceptable only before launch or after a backup; stated, not hidden |
| 2 | **Seed** — insert every record of `src/data/*.json` verbatim in file order inside one transaction: `categories`, `shop`, `products`, `reviews`, `team`, `faqs`, `subscriptions`, `orders` with `order_lines` (from each order's `items`: `bags_250` is `qty` × 2 when `variant` starts with `500 g`, else `qty`; `summary`, `note`, `_source`, `_invented` copied unchanged); then `setval('subscription_number_seq', max seeded number)` | Site data | `…_seed_site_data.up.sql` | `…_seed_site_data.down.sql` deletes the seeded rows by their ids | Runs once and is recorded in `schema_migrations`, **so restarting never re-adds a record the owner later deleted** (a start-up "insert if missing" step would; DATA-001.4 means no duplicates, not resurrection). A bad reference aborts the whole transaction, leaving no half-filled collection. Down is safe only for rows not yet edited, and deletes by id so the owner's own records are untouched |
| 3 | `accounts`, `sessions` | Sign-in | `…_accounts_sessions.up.sql` | `….down.sql` drops `sessions`, `accounts` | Yes on create; down destroys accounts (the owner is re-created from the secret at next start) |
| 4 | `login_attempts` | Sign-in | `…_login_attempts.up.sql` | `….down.sql` drops it | Yes; the table is disposable by nature |
| 5 | `uploads` | Admin | `…_uploads.up.sql` | `….down.sql` drops it | Yes on create; down loses uploaded pictures that records still point to — must not be run in production |

Why one file for tables 1: `orders`, `subscriptions` and `products` reference each other's ids, and DATA-001 requires all eight collections seeded and served (orders and deliveries return 404 until sign-in exists). The `orders.subscription_id`/`period` columns and `uq_orders_subscription_period` are created in file 1 even though the monthly run is a later P3 story: adding them later would be an `ALTER` on a populated table, and creating them now costs two nullable columns.

No migration here renames or tightens an existing column, so none needs expand/contract. Future indexes on populated tables use `CREATE INDEX CONCURRENTLY` in their own file (overview §5). Migrations 1–5 contain no `CONCURRENTLY`: their indexes are built on tables created in the same file.

An irreversible step: the **seed down-migration is lossy** for any record the owner has since edited (it removes by id); that is the cost of a data migration and is why Dev must not run a down migration in production.

## 9. Open questions

| Question | Owner | Blocking |
|---|---|---|
| How long are customers' name, phone, address and note kept on old orders and cancelled monthly deliveries? The SRS states no retention rule, so this schema keeps them indefinitely and never deletes an order. If the owner wants them cleared after, say, 24 months, that is an anonymising job over `orders` and `subscriptions`, not a schema change | stakeholder (via PM) | no |
| Does the owner want old uploaded pictures that no record points to cleaned up? ADMIN scope says replaced files are left in place; the schema assumes they are, and `uploads` can be pruned by a later job without a migration | stakeholder (via PM) | no |

