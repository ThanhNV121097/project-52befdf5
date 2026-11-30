# SRS — Data (site records served from the database)

Module: `data`
Design: [View the approved design](http://localhost:9403)
Design system: `design/design-system.md`

> Covers the plan item "Site data from the database". Writing records
> (create, edit, delete) belongs to the `admin` module; placing orders belongs
> to the `orders` module; who may read private records belongs to `auth`.

## 1. Purpose

The approved site reads its records — beans, origins, reviews, team, questions,
the shop's terms, orders and monthly deliveries — from JSON files shipped in
the front end. That cannot hold the owner's edits or customers' orders. This
module moves those records into the database, serves them through a paged,
filterable, searchable read API, and makes the front end read that API with the
same hooks it uses today, so no screen changes. Without it nothing the owner
edits and nothing a customer orders can persist.

## 2. Actors

| Actor | Who they are | What they may do in this module |
|---|---|---|
| Customer | Anyone not signed in | Read public records: live beans, origins, reviews, team, questions, the shop's terms |
| Owner / admin | Signed in (`auth` module) | Everything a customer may, plus read draft beans, orders and monthly deliveries with their private fields |
| Front end | The site's data layer | Calls the read API on behalf of either actor |

## 3. Scope

**In scope** — the functions specified below, by their plan titles:

- Site data from the database (including search, list values, ranges and sort on the same endpoint)

**Out of scope**

- Creating, editing and deleting records, and image upload — `admin` module.
- Placing an order or a monthly delivery, order numbers, stock changes — `orders` module.
- Order and monthly-delivery listing for the owner with its filters and status changes — `orders` module (it uses this read API).
- Sign-in and the session that makes a caller "signed in" — `auth` module.
- Public read access to orders and monthly deliveries — deliberately not offered; the only public order read is the confirmation of one order by its number (`ORDERS-002`).

## 4. Functional requirements

### 4.1 Site data from the database

**Requirement DATA-001 — Collections stored and seeded**

*As the* owner, *I want* every record I edited in the Studio to be in the database exactly as it was, *so that* nothing is lost, renamed or re-priced when the site goes live.

Behaviour:

1. The database holds eight collections: categories (shown as "Origins"), faqs ("Questions"), orders, products ("Beans"), reviews, shop ("Delivery and terms"), subscriptions ("Monthly deliveries") and team. Each field in `src/data/schema.json` is stored: prices as numbers in Vietnamese đồng, lists as lists, image and url fields as text, yes/no fields as booleans, and a reference field as a reference to a record of the named collection. Every record has an id (text) that identifies it, and a source (`owner`, `web:<page>` or `assumed`).
2. The order's lines (a list of objects with bean id, name, size-and-grind text, quantity, unit price, picture) come back exactly as stored.
3. On first start the database is filled with every record of every JSON file in `src/data/`, in file order, with every field value unchanged — including each bean's roast date, stock, status, prices for both bag sizes, notes, pictures, and the shop record `hat-moc`.
4. Starting again does not duplicate or overwrite records.
5. A reference that is empty in the JSON (a monthly delivery with "Roaster's choice") is stored as no reference and returned as an empty text, as the JSON had it.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | The seed JSON holds N records in a collection | The database is first started | The collection holds exactly N records |
| AC-2 | The JSON bean `cau-dat-bourbon` has price 175000 and price_500 330000 | The bean is read | Both prices come back as the same numbers |
| AC-3 | Any seeded bean | It is read | Its name, origin, roast, process, roast_date, stock, status, fact, notes, description, brew, recipe, altitude, variety, producer and three picture fields equal the JSON's |
| AC-4 | The shop record `hat-moc` | It is read | The delivery fee, free-delivery amount, delivery time, cut-off, districts (same order), cancel window, sold-out text, roast days, discount, ship day, rules, founded year and kilos a week equal the JSON's |
| AC-5 | The seeded order hm-1048 | It is read as a signed-in admin | Its two lines, subtotal 550000, delivery fee 0, total 550000, payment `cod` and note are as in the JSON |
| AC-6 | The database already holds the seed | The service restarts | The record counts do not change |
| AC-7 | A seeded record has `_source` `assumed` | It is read | The field `_source` comes back with `assumed` |
| AC-8 | A seeded review names bean `X` | The review is read | Its bean field equals `X` and `X` is a bean that exists |
| AC-9 | A monthly delivery with no bean | It is read as a signed-in admin | Its bean field is an empty text |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Bad reference in the seed | A record names a bean or origin that does not exist | The seed stops and reports the record; no half-filled collection is left |
| Permission | — | Not applicable: seeding runs at start-up, not as a user action |

**Data touched** — all eight collections, every schema field.

---

**Requirement DATA-002 — Read a page of a collection**

*As the* front end, *I want* a page of a collection with the total, *so that* the site and the management lists can show counts, page numbers and "Show more".

Behaviour:

1. Reading a collection returns `items` (the page), `total` (every match, not just this page), `page` and `limit`.
2. The page is 1-based and defaults to 1; the limit defaults to 12 and is at most 100 — a larger number is reduced to 100. A page or limit that is not a whole number of 1 or more is refused with a 400 and a message.
3. Without a sort, records come back in the seed's order (new records after the seed, in the order they were created); the order never changes between two identical reads.
4. A record's field may be given as a filter: `?status=live` keeps records whose field equals the value. A filter on a field that is not in the schema is refused with a 400 naming the field. An empty value filters nothing.
5. A page past the last returns no items, with the real `total`.
6. Records come back with exactly the field names the JSON used (`price_500`, `roast_date`, `delivery_fee`, `_source`, …). A hidden field (`_invented`, `items`) is returned.
7. A collection name that does not exist answers 404.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | 10 live beans exist | `products?page=1&limit=4` is read | 4 items, `total` 10, `page` 1, `limit` 4 |
| AC-2 | The same | `products?page=3&limit=4` is read | 2 items |
| AC-3 | The same | `products?page=4&limit=4` is read | 0 items, `total` 10 |
| AC-4 | The same | `products?limit=500` is read | `limit` in the answer is 100 |
| AC-5 | The same | `products?limit=0` is read | 400 with a message |
| AC-6 | The same | `products` is read twice | Both answers list the ids in the same order, the seed's |
| AC-7 | 3 beans have roast `light` | `products?roast=light` is read | 3 items and `total` 3 |
| AC-8 | Any | `products?colour=red` is read | 400 naming `colour` |
| AC-9 | Any | `products?roast=` is read | Every bean is returned |
| AC-10 | Any | `widgets` is read | 404 |
| AC-11 | Any | A bean is read | The keys `price_500`, `roast_date`, `image_back` and `_source` are present |
| AC-12 | Any | `products` is read without `page` or `limit` | `page` is 1 and `limit` is 12 |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Invalid input | Non-numeric page or limit | 400 with a message naming the parameter |
| Unknown field | Filter on a field not in the schema | 400 naming the field |
| Unknown collection | Name not one of the eight | 404 |
| Boundary | `limit` 1 and 100 | Accepted; 101 is reduced to 100 |
| Permission | Private data | See DATA-005 |

**Data touched** — reads any collection.

---

**Requirement DATA-003 — Search, several values, ranges and sort**

*As a* customer, *I want to* search the beans and narrow them by several origins, processes and a price band, *so that* the shop's search box and filters work.

Behaviour:

1. `q` is free text. A record matches when every word of `q` appears in at least one of the searched fields, ignoring case and accents ("dak" finds "Đắk Lắk"; "JASMINE" finds "Jasmine"). `search` names the fields to search; for beans the shop asks for name, fact, description, notes (any entry), variety and producer. When `search` is missing, every text field of the collection that the caller may read is searched. A field named in `search` that is not in the schema, or that the caller may not read, is refused with a 400.
2. A field repeated (`category=a&category=b`) keeps records matching any of the values; different fields combine with "and". A list-type field (`notes`, `brew`) matches when it holds the value.
3. A range uses `<field>_gte` and `<field>_lte`, inclusive, on number, price and text (ISO date) fields: `price_gte=150000&price_lte=249999` keeps the middle price band.
4. `sort` names a field; a leading `-` sorts descending (`-roast_date`, `price`, `-price`). Ties break by the seed's order. A sort on an unknown field is refused with a 400.
5. `total` counts the filtered and searched set, not the collection.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | A bean whose notes include "Jasmine" | `products?q=JASMINE&search=notes` is read | That bean is returned |
| AC-2 | A bean named "Robusta Honey Đắk Lắk" | `q=dak&search=name` is read | That bean is returned |
| AC-3 | A bean whose producer is "Cầu Đất Farm" | `q=cau dat&search=producer` is read | That bean is returned |
| AC-4 | Any | `q=zzzz` is read | 0 items and `total` 0 |
| AC-5 | Beans of origins `a` and `b` and `c` | `category=a&category=b` is read | Only beans of `a` or `b` come back; `total` counts only them |
| AC-6 | Any | `category=a&process=honey` is read | Only beans of `a` that are honey-processed come back |
| AC-7 | Beans priced 100000, 175000 and 270000 | `price_lte=149999` is read | Only the 100000 bean comes back |
| AC-8 | The same | `price_gte=150000&price_lte=249999` is read | Only the 175000 bean comes back |
| AC-9 | The same | `price_gte=250000` is read | Only the 270000 bean comes back |
| AC-10 | Beans with differing roast dates | `sort=-roast_date` is read | The newest roast date is first |
| AC-11 | Any | `sort=price` is read | The lowest price is first |
| AC-12 | Any | `sort=-price` is read | The highest price is first |
| AC-13 | 9 beans match and `limit=4` | `page=1` is read | 4 items and `total` 9 |
| AC-14 | Any | `sort=colour` is read | 400 naming `colour` |
| AC-15 | Any | `q=ethiopia jasmine` is read with `search=name,notes` | Only beans where both words appear in name or notes come back |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Invalid input | Unknown field in `search`, a range or `sort` | 400 naming the field |
| Empty search | `q` is empty or only spaces | Filters nothing |
| Permission | A signed-out caller names a private field in `search` | 400; private fields are never searchable by the public |

**Data touched** — reads any collection.

---

**Requirement DATA-004 — Read one record**

*As the* front end, *I want* one record by its id, *so that* the bean page, the order page and the management record pages open.

Behaviour:

1. Reading a record returns it with the same field names as in the list.
2. An id that does not exist answers 404 with a message; an id that exists but the caller may not read (a draft bean for a signed-out caller) answers 404 as well.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | Bean `cau-dat-bourbon` exists | It is read | The record returns with its fields |
| AC-2 | No bean `nope` | `products/nope` is read | 404 |
| AC-3 | Origin `ethiopia` exists | `categories/ethiopia` is read | Its name, region, line and image return |
| AC-4 | The shop record | `shop/hat-moc` is read | The terms return |
| AC-5 | A draft bean | It is read signed out | 404 |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Not found | The id matches nothing | 404 with a message |

**Data touched** — reads one record.

---

**Requirement DATA-005 — What the public may read**

*As the* owner, *I want* customers to see only what is on sale and never see customers' details, *so that* drafts and private data stay private.

Behaviour:

1. A caller who is not signed in reads only beans with status `live`, whether or not the request filters on status; draft beans are absent from lists, counts and single reads.
2. Orders and monthly deliveries are not public collections. Until sign-in exists the service does not serve their list or record routes at all (404); once sign-in exists a signed-out caller gets 401. A signed-in admin reads them in full. The only public read of an order is the confirmation by its number (`ORDERS-002`), which returns no private field.
3. The fields marked private in the schema — customer, phone, address, note of orders; customer, phone, address of monthly deliveries — are returned only to a signed-in admin.
4. The other collections (origins, questions, reviews, team, the shop's terms) are public.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | One draft bean and nine live beans | A signed-out caller reads `products` | `total` is 9 and the draft is absent |
| AC-2 | The same | A signed-out caller reads `products?status=draft` | 0 items |
| AC-3 | The same | A signed-in admin reads `products` | `total` is 10 |
| AC-4 | A draft bean | A signed-out caller reads it by id | 404 |
| AC-5 | Sign-in exists | A signed-out caller reads `orders` | 401 |
| AC-6 | Sign-in exists | A signed-out caller reads `subscriptions` | 401 |
| AC-7 | Sign-in does not yet exist | `orders` is read | 404 |
| AC-8 | A signed-in admin | Reads `orders` | Each order includes customer, phone, address and note |
| AC-9 | Any | A signed-out caller reads `reviews`, `team`, `faqs`, `categories` and `shop/hat-moc` | Each answers 200 |
| AC-10 | Any | A signed-out caller reads `products?search=notes&q=x` | 200; no private field appears in any answer |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Not permitted | Signed-out read of orders or monthly deliveries | 401 (404 before sign-in exists); no record is returned |
| Not permitted | Signed-out search over a private field | 400 (DATA-003) |

**Data touched** — reads status of beans; private fields of orders and monthly deliveries.

---

**Requirement DATA-006 — The front end reads the API**

*As a* customer or the owner, *I want* every page to show the database's records without any screen changing, *so that* the shop and the management lists look and behave as approved.

Behaviour:

1. The data layer keeps its exports and what each returns: `useCollection`, `useRecord`, `schema`, and the types. Its address is `import.meta.env.VITE_API_URL` and, when that is not set, `/api`. `setCollection` and `collections()` stay exported and keep working, so the management screens that still use them compile until the `admin` and `orders` modules replace them.
2. `useCollection` asks for the first page on mount and, when `loadMore` is called, appends the next page. When `page` is given, `items` is that page alone. A filter, search or sort change starts again from the first page. `total` is the answer's `total`; `hasMore` is true while fewer items are loaded than `total`.
3. A request for a page size above 100 is made as several requests of at most 100 and joined, up to that size.
4. The hooks translate the front end's query into the API's: a plain value is a filter; a list is a repeated field; `{from, to}` is `_gte` and `_lte`; `q` and `search` are passed as they are; `sort` is passed as it is. An empty value is not sent.
5. `loading` is true from the moment a request is sent until it is answered; `error` holds the failure when a request fails, and the items already loaded stay. No screen shows a new error panel: the approved design has none.
6. `useRecord` reads one record: a 404 gives no item and no error (pages show their own "not found" state); another failure gives an error.
7. Every JSON file in `src/data/` except `schema.json` is deleted.
8. A page showing a page past the last (the person narrowed a filter while on page 7) shows the last page.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | `/shop` is open with 20 live beans and a page size of 9 | The page loads | One request for the first page is sent and 9 cards show with the count 20 |
| AC-2 | The same | The customer presses "Show more beans" | A request for page 2 is sent and 18 cards show |
| AC-3 | The same | The customer ticks an origin | The list restarts from page 1 with only that origin's beans |
| AC-4 | The Light chip and a price band are active | The request is made | It carries `roast=light`, `price_gte` and `price_lte` and `status=live` |
| AC-5 | The customer ticks two origins | The request is made | `category` appears twice |
| AC-6 | A request is pending | The page is shown | `loading` is true; once answered it is false |
| AC-7 | The server answers 500 | The page is shown | `error` is set, no new panel shows and the loaded cards stay |
| AC-8 | `/shop/nope` is open | The page loads | The bean page's "That bean is not on the shelf any more." shows |
| AC-9 | A hook asks for a page size of 250 | The requests are made | Three requests of at most 100 are made and the items are joined |
| AC-10 | The build is made | The files in `src/data/` are listed | Only `schema.json` and `index.ts` remain |
| AC-11 | An admin list is on page 7 and a filter leaves 2 pages | The list loads | Page 2 shows |
| AC-12 | The page `VITE_API_URL` is not set | A request is made | It goes to `/api/v1/...` |
| AC-13 | The site is built | Any component is compared with the approved design | No component file other than the data layer has changed |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Upstream failure | The API is unreachable or answers 5xx | `error` is set; loaded items stay; no new screen state (the design has none) |
| Not found | `useRecord` gets 404 | No item, no error |
| Boundary | Page size 1 and 500 | Page size 1 is one request; 500 is five requests of 100 |

**Data touched** — reads any collection through the API.

## 5. Screens

| Screen | Section in the design | Functions it serves | States that must exist |
|---|---|---|---|
| Beans, Bean, Home, Contact, About, Order placed, Monthly delivery and the management lists | The pages named in `SITE-001` to `SITE-012` | DATA-001 to DATA-006 | As the `site` module lists them; this module adds none |

## 6. Non-functional requirements

| Area | Requirement |
|---|---|
| Performance | A read of one page with filters over a collection of 1,000 records answers within 500 ms at p95 with 20 requests at a time |
| Integrity | A prices column never holds a fraction of a đồng; stock is never below 0 |
| Privacy | A signed-out caller's answer never contains customer, phone, address or note of an order or monthly delivery |
| Localisation | Search ignores case and Vietnamese accents |

## 7. Dependencies and assumptions

- **Depends on:** `auth` for "signed in" (until it lands, private collections are not served); the JSON files in `src/data/` as the seed.
- **Assumption:** the seeded orders and monthly deliveries are the design's demo records (`_source` assumed). They are kept, as the brief says no record may be lost.

| Open question | Proposed default | Who decides |
|---|---|---|
| Should the demo orders and monthly deliveries be removed before the shop opens, since they would count in "Cash to collect" and "New orders" | Keep them as seeded; the owner cancels them from the Orders screen | Stakeholder |
| The order number of a guessable id (`hm-1048`) lets anyone read that order's non-private lines | Accepted: the confirmation shows no name, phone, address or note | Stakeholder |

## 8. Traceability

| Plan item | Requirement ids | Test cases |
|---|---|---|
| Site data from the database | DATA-001, DATA-002, DATA-003, DATA-004, DATA-005, DATA-006 | `test-cases/site-data-from-the-database.md` |
