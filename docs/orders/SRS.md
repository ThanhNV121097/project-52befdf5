# SRS — Orders (orders, monthly deliveries, and managing them)

Module: `orders`
Design: [View the approved design](http://localhost:9403)
Design system: `design/design-system.md`

> Covers the plan items "Place orders and monthly deliveries", "Manage orders
> and monthly deliveries" and "Create orders from monthly deliveries
> automatically". The customer screens (Bag, Check out, Order placed, Monthly
> delivery) and the management screens (Overview, Orders, Order, Monthly
> deliveries) exist in the approved design on mock data; this module makes them
> real. Payment is cash on delivery only.

## 1. Purpose

Customers order beans and ask for a monthly delivery without an account and pay
the courier in cash; the owner sees each order, moves it from "New" to
"Delivered" or cancels it, and sees what needs attention today. The server, not
the browser, decides prices, stock, delivery fee, totals and order numbers, so a
customer cannot change what they pay. Without this module the shop is a
catalogue that cannot sell.

## 2. Actors

| Actor | Who they are | What they may do in this module |
|---|---|---|
| Customer | Anyone on the public site, no account | Place an order, ask for a monthly delivery, read the confirmation of one order by its number |
| Owner / admin | Signed in (`auth` module) | List and open orders and monthly deliveries with customers' details, move orders along or cancel them, change a monthly delivery's status, read the overview |
| Scheduler | The service itself | On each monthly ship day, turn active monthly deliveries into orders |

## 3. Scope

**In scope** — the functions specified below, by their plan titles:

- Place orders and monthly deliveries
- Manage orders and monthly deliveries
- Create orders from monthly deliveries automatically

**Out of scope**

- Online card payment, refunds, invoices and VAT receipts — deliberately not built; the owner chose cash on delivery and nothing is paid on the site.
- Customer accounts, order history for a customer, customer-side pause or cancel — deliberately not built; customers have no accounts and pause, skip or stop a monthly delivery by phone or Zalo, and the owner records it.
- Emailing or texting the customer — not requested; the owner calls or messages on Zalo.
- Editing an order's lines, prices or customer details after it is placed — not built; the owner cancels and the customer orders again.
- Editing a monthly delivery's bean, size, grind or bags — not built; the owner changes its status only (see §7).
- Courier routing and delivery-fee rules per district — one fee and one free-delivery amount for every district.
- Editing beans, terms and districts — `admin` module. Sign-in — `auth` module. Reading collections — `data` module.

## 4. Functional requirements

### 4.1 Place orders and monthly deliveries

**Requirement ORDERS-001 — Place an order**

*As a* customer, *I want to* order the beans in my bag for cash on delivery, *so that* the roastery brings them to me.

Behaviour:

1. An order has: name, phone, street address, district, an optional note, and one or more lines. Each line names a bean, a size (250 g or 500 g), a grind (whole bean, phin, pour-over, espresso) and a quantity.
2. Name, phone and address are required. Name up to 80 characters, address up to 200, note up to 500. The phone, after removing spaces, dots, hyphens and a leading +, is 9 to 11 digits. The district is one of the districts in the shop's terms, exactly as written there.
3. There is at least one line and at most 20. Quantity of a line is 1 to 10. For one bean, all its lines together hold at most 10 bags (the shop's rule: "Each order takes up to 10 bags of one bean").
4. The server reads each bean's own price for the size (250 g price or 500 g price) and ignores any price, name, total or fee the browser sends. A line's total is price × quantity; the subtotal is the sum; the delivery fee is the shop's fee, or 0 when the subtotal is at or above the shop's free-delivery amount; the total is subtotal plus fee; payment is `cod`.
5. Every bean in the order must exist and be On sale. Stock is counted in 250 g bags: a 250 g bag takes 1, a 500 g bag takes 2. If a bean has fewer than the order needs, the order is refused with a message that names the bean: "<name> is sold out." (0 left) or "Only N × 250 g of <name> are left." The customer's bag is not changed.
6. A bean that is a draft or no longer exists is refused with "<name> is no longer available." (or "A bean in your bag is no longer available." when it no longer exists).
7. A district not offered is refused with "We do not deliver to that district."; the other refusals have a message naming the field.
8. The order is saved as a whole or not at all: all lines, the stock reduction and the number together. Two customers ordering the last bags at the same moment: one succeeds and the other is refused as sold out. Stock never goes below 0.
9. The order gets the next number after the highest existing one, written `hm-` and four or more digits (the seed ends at hm-1048, so the next is hm-1049). Numbers are never reused or duplicated.
10. A new order has status `new` and the time it was placed in Vietnam time to the minute (2026-11-30T09:12). Each line keeps a copy of the bean's name, size and grind text, quantity, unit price and picture at the time of the order.
11. A request whose hidden field `website` is not empty is refused with 400 and nothing is saved.
12. The answer gives the new order's number.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | Bourbon 250 g price 175000, 500 g price 330000; fee 25000, free from 500000; hm-1048 is the highest | A customer orders 1 × Bourbon 500 g Phin and 2 × Phin Quận 3 Blend 250 g (110000) | The order is hm-1049 with subtotal 550000, fee 0, total 550000, payment cod, status new |
| AC-2 | The same | A customer orders 1 × Bourbon 250 g | Subtotal 175000, fee 25000, total 200000 |
| AC-3 | The same | The request claims price 1 for Bourbon 250 g | The saved line price is 175000 and the total is computed from it |
| AC-4 | The same | The request claims delivery_fee 0 and total 1 | The saved fee and total are the server's |
| AC-5 | The subtotal is exactly 500000 | The order is placed | The fee is 0 |
| AC-6 | The subtotal is 499999 | The order is placed | The fee is 25000 |
| AC-7 | Bourbon has 10 bags | A customer orders 2 × 500 g | Bourbon has 6 bags afterwards |
| AC-8 | Bourbon has 3 bags | A customer orders 2 × 500 g (needs 4) | Refused with "Only 3 × 250 g of Cầu Đất Bourbon are left." and stock stays 3 |
| AC-9 | Bourbon has 0 bags | A customer orders it | Refused with "Cầu Đất Bourbon is sold out." |
| AC-10 | An order has two lines and the second is sold out | The order is placed | Refused, and the first line's stock is unchanged |
| AC-11 | A bean is a draft | A customer orders it | Refused with "<name> is no longer available." |
| AC-12 | The bean id does not exist | A customer orders it | Refused with "A bean in your bag is no longer available." |
| AC-13 | The district is "Hà Nội" | The order is placed | Refused with "We do not deliver to that district." |
| AC-14 | The district is "Quận 3" | The order is placed | Accepted |
| AC-15 | The lines are empty | The order is placed | Refused with a message |
| AC-16 | Name is empty or only spaces | The order is placed | Refused with a message naming Name |
| AC-17 | Phone is "12345" | The order is placed | Refused with a message naming Phone |
| AC-18 | Phone is "0901 234 567" | The order is placed | Accepted and stored as typed |
| AC-19 | One bean in two lines totals 11 bags | The order is placed | Refused with "You can order up to 10 bags of <name> at a time; for more, message us on Zalo." |
| AC-20 | One bean in lines totalling exactly 10 bags and enough stock | The order is placed | Accepted |
| AC-21 | Two customers each order the last 2 bags at once | Both are sent | Exactly one is accepted and stock is 0 |
| AC-22 | The hidden `website` field holds text | The order is placed | 400 and no order exists |
| AC-23 | An order is saved | The order is read | Each line holds the bean's name, size and grind text, quantity, unit price and picture |
| AC-24 | Two orders are placed at the same moment | Both are accepted | Their numbers differ |
| AC-25 | A bean's price is changed after an order | The order is read | Its lines and total are unchanged |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Invalid input | Required field empty, phone malformed, quantity outside 1 to 10, unknown size or grind, too many lines | 400 with a message naming the field; nothing saved |
| Unavailable | Bean draft, deleted, or short of stock | Behaviour 5 and 6; nothing saved |
| Out of area | District not offered | Behaviour 7; nothing saved |
| Conflict | Last bags taken at the same moment | Behaviour 8 |
| Spam | Hidden field filled | 400; nothing saved |
| Permission | — | Not applicable: placing an order needs no account |

**Data touched**

| Field | Type | Required | Rule |
|---|---|---|---|
| Name | text | yes | 1 to 80 characters |
| Phone | text | yes | 9 to 11 digits |
| Address | text | yes | 1 to 200 characters |
| District | text | yes | One of the shop's districts |
| Note | text | no | Up to 500 characters |
| Lines | list | yes | 1 to 20; bean, size, grind, quantity 1 to 10 |
| Subtotal, delivery fee, total | whole đồng | server | Computed by the server |
| Payment | text | server | `cod` |
| Status | text | server | `new` |
| Number | text | server | `hm-` and digits, unique |
| Placed | text | server | Vietnam time to the minute |

---

**Requirement ORDERS-002 — Read the confirmation of one order**

*As a* customer, *I want to* open my order's page by its number, *so that* I can see what I ordered and where it is.

Behaviour:

1. The order page reads one order by its number. The answer holds only: number, placed time, status, district, lines (bean id, name, size and grind text, quantity, unit price, picture), subtotal, delivery fee, total and payment.
2. It holds no customer name, phone, address or note, whoever asks and whether or not they are signed in. (A signed-in admin gets the private fields from the management read, `ORDERS-005`.)
3. An unknown number answers 404 and the page shows "We could not find that order."
4. The page follows the order's status: Received, Packing, Out for delivery, Delivered; a cancelled order shows "This order was cancelled. Nothing is owed."

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | Order hm-1048 exists | `/order/hm-1048` opens signed out | The page shows its lines, totals and the Packing step highlighted |
| AC-2 | The same | The answer is inspected | It has no `customer`, `phone`, `address` or `note` |
| AC-3 | Order hm-9999 does not exist | `/order/hm-9999` opens | "We could not find that order." shows |
| AC-4 | The owner moves the order to Out for delivery | The customer reloads the page | Three steps are highlighted |
| AC-5 | The owner cancels the order | The customer reloads the page | "This order was cancelled. Nothing is owed." shows |
| AC-6 | A customer's own order was just placed | The page opens | The heading shows the new number in capitals |
| AC-7 | Signed out | `GET orders` (the list) is requested | 401 (the list is private) |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Not found | Unknown number | 404 and the missing state |
| Privacy | Any caller | No private field is returned |

**Data touched** — one order's non-private fields.

---

**Requirement ORDERS-003 — Checkout sends the order and shows how it went**

*As a* customer, *I want* the checkout button to place the order and tell me clearly if it could not be placed, *so that* I never wonder whether I ordered.

Behaviour:

1. `placeOrder`, `startSubscription`, the types `Customer` and `MonthlyChoice`, and `EXAMPLE_LINES` keep their names, now in a module that calls the server. `placeOrder` is asynchronous and answers the new number; it sends each bag line's bean, size, grind and quantity, never a price.
2. Pressing "Place order" with every field filled and a district chosen sends the order; the button reads "Placing…" and is disabled until the answer arrives.
3. On success the bag is emptied and the customer lands on `/order/<number>`.
4. The owner is also told through the site inbox: a message "Order HM-1049" with the lines and the note, the customer's name and phone, the address and "COD". If the inbox fails, the order stays placed and the customer still lands on the order page.
5. On a refusal the bag stays as it was, the typed fields stay, the button returns to "Place order" and the server's message shows in the form's existing alert line above the buttons.
6. If the server cannot be reached, the alert line reads "The order could not be placed. Please try again, or call us." and nothing is emptied.
7. The hidden `website` field filled sends nothing, as in the design.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | The bag holds 1 × Bourbon 500 g Phin; the form is filled; district "Bình Thạnh" | The customer presses "Place order" | The bag is empty and `/order/hm-<next>` opens showing the server's total |
| AC-2 | The same | The button is pressed | It reads "Placing…" and is disabled until the answer |
| AC-3 | A line's bean sold out meanwhile | The customer presses "Place order" | The alert shows "<name> is sold out." and the bag and the fields are unchanged |
| AC-4 | The server is unreachable | The customer presses "Place order" | The alert shows "The order could not be placed. Please try again, or call us." and the bag is unchanged |
| AC-5 | The bag holds a line whose price in the browser was altered to 1 | The customer presses "Place order" | The order page shows the real price and total |
| AC-6 | The order is saved | The owner's inbox is checked | A message beginning "Order HM-" with the lines and the customer's phone is there |
| AC-7 | The inbox refuses | The order is saved | The customer still lands on the order page |
| AC-8 | The order is saved | The owner opens Orders | The order shows under status New with the correct total |
| AC-9 | The customer presses "Place order" twice quickly | Both presses happen | Only one order is made |
| AC-10 | The district is "Hà Nội" in a doctored request | The server answers | The alert shows "We do not deliver to that district." |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Refusal | Server message | Behaviour 5 |
| Upstream failure | Server unreachable | Behaviour 6 |
| Inbox down | The owner's inbox refuses | Behaviour 4 |

**Data touched** — the bag; the fields of ORDERS-001.

---

**Requirement ORDERS-004 — Ask for a monthly delivery**

*As a* customer, *I want to* ask for a bean, size, grind and number of bags every month, *so that* I never run out.

Behaviour:

1. A request has: name, phone, address, district (rules as ORDERS-001 behaviour 2), a bean (an On-sale bean with bags left, or none for "Roaster's choice"), a size (250 g or 500 g), a grind (whole bean, phin, pour-over, espresso) and bags a month (1 to 6).
2. The server computes the monthly price and ignores any price from the browser: the bag price is the bean's price for the size; for the roaster's choice it is the average price of that size over all On-sale beans, rounded to the nearest 1.000 ₫; the full price is bag price × bags; the monthly price is the full price less the shop's monthly discount percentage, rounded to the nearest 1.000 ₫.
3. The delivery is saved with status `active` and the start date (today, Vietnam time, 2026-11-30 form), and gets an id. Nothing is taken from stock and nothing is paid.
4. The answer gives the saved delivery's id and its monthly price; the confirmation card shows that price (not one the browser worked out).
5. A bean that is a draft, no longer exists or has no bags left is refused with "<name> is not available for monthly delivery."; a bag count outside 1 to 6 or an unknown size or grind is refused with a message naming the field.
6. The owner is told through the site inbox: "Monthly delivery: 2 × <bean> (250 g · Phin) — 315.000 ₫ a month" with the name, phone and address. If the inbox fails the request stays saved.
7. While sending, "Start my delivery" reads "Starting…" and is disabled; a refusal shows its message in the form's alert line and keeps the typed values; an unreachable server shows "The request could not be sent. Please try again, or call us."; success shows the confirmation card of SITE-009.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | Discount 10; Bourbon 250 g is 175000 | A customer asks for 2 × Bourbon 250 g Phin | Saved with monthly 315000, status active, start date today |
| AC-2 | The same | The request claims monthly 1000 | The saved monthly is 315000 |
| AC-3 | Discount 10; the live beans' 250 g prices average 190200 | A customer asks for 2 bags, roaster's choice, 250 g | The bag price is 190000 and the monthly price 342000 |
| AC-4 | Discount 0 | A customer asks for 1 × Bourbon 500 g | Monthly 330000 |
| AC-5 | The request has bags 7 | It is sent | Refused with a message naming Bags |
| AC-6 | The request has bags 0 | It is sent | Refused |
| AC-7 | The request has bags 6 | It is sent | Accepted |
| AC-8 | The bean is a draft | It is sent | Refused with "<name> is not available for monthly delivery." |
| AC-9 | The bean has 0 bags | It is sent | Refused with the same message |
| AC-10 | The district is not offered | It is sent | Refused with "We do not deliver to that district." |
| AC-11 | The request is saved | The owner opens Monthly deliveries | The delivery shows with customer, district, bean, size, grind, bags, monthly price and Active |
| AC-12 | The request is saved | The stock of the bean is read | It is unchanged |
| AC-13 | The request is accepted | The confirmation shows | The price on it equals the saved monthly price |
| AC-14 | The server is unreachable | The customer presses "Start my delivery" | The alert shows the unreachable message and the form keeps its values |
| AC-15 | The request is saved | The owner's inbox is checked | A message beginning "Monthly delivery:" is there |
| AC-16 | The inbox refuses | The request is saved | The confirmation card still shows |
| AC-17 | The request is sent | The button is checked | It reads "Starting…" and is disabled until the answer |
| AC-18 | The phone is "abc" | It is sent | Refused with a message naming Phone |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Invalid input | Field empty or malformed; bags outside 1 to 6; unknown size or grind | 400 naming the field; nothing saved |
| Unavailable | Bean draft, deleted or sold out | Behaviour 5 |
| Out of area | District not offered | Message as ORDERS-001 |
| Upstream failure | Server unreachable | Behaviour 7 |
| Permission | — | Not applicable: no account is needed |

**Data touched**

| Field | Type | Required | Rule |
|---|---|---|---|
| Customer, phone, address, district | text | yes | As ORDERS-001 |
| Bean | reference | no | On-sale bean with bags left; empty for roaster's choice |
| Size | choice | yes | 250g, 500g |
| Grind | choice | yes | whole, phin, pour-over, espresso |
| Bags a month | whole number | yes | 1 to 6 |
| A month | whole đồng | server | Computed |
| Started | date | server | Today, Vietnam time |
| Status | choice | server | `active` |

### 4.2 Manage orders and monthly deliveries

**Requirement ORDERS-005 — List and open orders**

*As the* owner or an admin, *I want to* see every order with the customer's details, newest first, *so that* I know what to pack and where it goes.

Behaviour:

1. `/admin/orders` lists orders newest first with the columns Order (number in capitals), Placed, Customer, District, Total and Status, with a search box ("Search orders"), a Status filter (New, Packing, Out for delivery, Delivered, Cancelled), sortable columns and page controls (20 a page). There is no "Add".
2. The search finds an order by its number (`hm-1048` or `1048`), by customer name or by phone (spaces and accents ignored). The server also filters by district and by a placed-date range; the screen offers the Status filter only, as designed.
3. A row opens `/admin/orders/:id`: a panel headed "<NUMBER> · <placed> · <district>" with "What you ordered" (each line: picture, name, size and grind, quantity × unit price, line total) and "To pay the courier"; and the order's fields — Placed, Status, Customer, Phone, District, Address, Beans, Note from the customer, Beans total, Delivery, To collect, Payment.
4. Only a signed-in person may read orders. Customer, phone, address and note are returned only to them. A signed-out request answers 401 and returns none of the fields.
5. Of the fields on the order page only Status can be changed; the others are shown and cannot be edited. An order cannot be deleted: the Delete button is not offered on the Orders list or the order page.
6. The list shows its loading state while waiting; when there are no orders it shows "Nothing here yet" (no "Add"), and when filters match nothing "Nothing matches those filters" with "Clear filters". An order number that does not exist shows "This record is not here". A failed request shows an alert notice with the server's message.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | A customer has placed an order | The owner reloads `/admin/orders` | The order is the first row, Status New, with the right total |
| AC-2 | Twelve orders exist | The list shows | The newest placed order is first |
| AC-3 | 25 orders exist | The list shows | 20 rows show and page 2 holds 5 |
| AC-4 | The Status filter is "New" | The list shows | Only new orders show |
| AC-5 | The owner searches "1048" | The list shows | Order HM-1048 shows |
| AC-6 | The owner searches "Lan" | The list shows | Orders whose customer contains "Lan" show |
| AC-7 | The owner searches "0901234567" | The list shows | The order whose phone is "0901 234 567" shows |
| AC-8 | The owner searches "thao" | The list shows | The order for "Thảo" shows |
| AC-9 | The owner opens an order | The page shows | The lines, the panel heading, and the fields with the private ones show |
| AC-10 | Signed out | `GET orders/hm-1048` as the management read is requested | 401 and no private field |
| AC-11 | Signed out | The list is requested | 401 |
| AC-12 | An order exists | The owner looks for a Delete button | There is none on the list or on the page |
| AC-13 | The owner opens `/admin/orders/hm-0000` | The page loads | "This record is not here" shows |
| AC-14 | The request for the list fails | The page shows | An alert notice shows the message |
| AC-15 | No order exists | The list shows | "Nothing here yet" shows and no "Add" |
| AC-16 | The API is asked for district "Quận 3" and placed from 2026-11-28 | The list is requested | Only orders in that district and range come back |
| AC-17 | The order page shows | The owner tries to edit Customer | The field cannot be edited |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Not permitted | Signed out | 401; no record |
| Not found | Unknown number | 404; "This record is not here" |
| Empty | No orders / no match | Empty states of behaviour 6 |
| Upstream failure | Request fails | Alert notice; the previous rows stay |

**Data touched** — orders with private fields: customer, phone, address, note.

---

**Requirement ORDERS-006 — Move an order along or cancel it**

*As the* owner or an admin, *I want to* record that an order is being packed, is out for delivery, is delivered or is cancelled, *so that* the customer's page and my figures are right.

Behaviour:

1. An order moves one step at a time along New → Packing → Out for delivery → Delivered. From New, Packing or Out for delivery it may also move to Cancelled. A Delivered or Cancelled order cannot be changed again. Any other change is refused with "An order cannot move from <A> to <B>." naming the two statuses as shown on screen.
2. The order page's Status field offers the five statuses; pressing "Save changes" applies the change, shows "Saved." and the page shows the new status in place. The list's Status badge and the menu's count of New orders follow after the change.
3. Choosing Cancelled and pressing "Save changes" first asks "Cancel <NUMBER>?" with the note "Its bags go back on the shelf." and a confirm button; nothing is saved until the owner confirms.
4. Cancelling returns every bag the order took out of stock, to the same beans (a 500 g bag returns 2 × 250 g). Stock is returned once: a second cancel is refused as above.
5. The customer's order page follows the status at once on reload.
6. A change is applied only if the order is still in the status the page showed; if another person changed it first, the save is refused with "This order was changed by someone else. Reload to see its status." and nothing changes.
7. A signed-out request answers 401.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | An order is New | The owner sets Packing and saves | "Saved." shows, the page shows Packing, and the customer's page highlights Packing |
| AC-2 | The order is Packing | The owner sets Out for delivery and saves | The status is Out for delivery |
| AC-3 | The order is Out for delivery | The owner sets Delivered and saves | The status is Delivered |
| AC-4 | The order is New | The owner sets Delivered and saves | Refused with "An order cannot move from New to Delivered." |
| AC-5 | The order is Delivered | The owner sets Packing and saves | Refused with the message naming Delivered and Packing |
| AC-6 | The order is Cancelled | The owner sets New and saves | Refused |
| AC-7 | The order is Delivered | The owner sets Cancelled and saves | Refused |
| AC-8 | An order took 2 × 500 g of Bourbon (stock was 10, is now 6) | The owner cancels and confirms | Bourbon has 10 bags |
| AC-9 | The same | The owner sets Cancelled and presses Save | A confirmation "Cancel HM-… ?" with "Its bags go back on the shelf." shows and stock is still 6 |
| AC-10 | The confirmation shows | The owner dismisses it | The status and the stock are unchanged |
| AC-11 | The order is New | The owner cancels and confirms | The customer's page shows "This order was cancelled. Nothing is owed." |
| AC-12 | The order was cancelled | A second cancel is requested | Refused and stock is not returned twice |
| AC-13 | The order is Packing | The owner cancels from Packing | Allowed; stock returns |
| AC-14 | The order is Out for delivery | The owner cancels | Allowed; stock returns |
| AC-15 | Two admins have the order open as New | One saves Packing, then the other saves Cancelled | The second is refused with "This order was changed by someone else. Reload to see its status." |
| AC-16 | A New order exists | The owner moves it to Packing | The menu's count of New orders drops by 1 |
| AC-17 | Signed out | A status change is requested | 401 |
| AC-18 | The order is cancelled | The owner reopens the page | The Status field cannot be changed |
| AC-19 | The order had a bean's stock lowered to 0 by it | It is cancelled | That bean's stock is 2 (the units returned) |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Invalid transition | Skipping a step, or leaving a final status | Refused with the message of behaviour 1 |
| Conflict | Someone else changed the status first | Behaviour 6 |
| Not permitted | Signed out | 401 |
| Not found | The order does not exist | 404 and "This order no longer exists." |
| Upstream failure | The request fails | Alert notice; the status shown stays the old one |

**Data touched** — order status; stock of the beans on the order's lines.

---

**Requirement ORDERS-007 — List monthly deliveries and change their status**

*As the* owner or an admin, *I want to* see who has a monthly delivery and pause, resume or stop it when they call me, *so that* the record matches what the customer told me.

Behaviour:

1. `/admin/subscriptions` lists Customer, District, Bean ("Roaster's choice" when none), Size, Grind, Bags, A month and Status (Active, Paused, Cancelled), with a search box, a Status filter, sorting and page controls (20 a page). Customer, phone and address are returned only to a signed-in person.
2. The owner changes a delivery's status from its Edit dialog: Active ↔ Paused, and Active or Paused → Cancelled. A Cancelled delivery cannot be changed again (the customer asks again on the site). Other fields are shown and cannot be edited. A delivery is not deleted: Delete and Add are not offered.
3. Pausing or cancelling needs no action from the customer, who has no account.
4. A change takes effect for the next monthly run (`ORDERS-009`); orders already created stay.
5. Empty, loading and error states are those of ORDERS-005 behaviour 6, with "Nothing here yet" and no "Add".

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | A customer has asked for a monthly delivery | The owner reloads the list | It shows with its bean, size, grind, bags and monthly price, Active |
| AC-2 | A delivery is Active | The owner sets Paused and saves | The list shows Paused after a reload |
| AC-3 | A delivery is Paused | The owner sets Active and saves | It shows Active |
| AC-4 | A delivery is Active | The owner sets Cancelled and saves | It shows Cancelled |
| AC-5 | A delivery is Cancelled | The owner sets Active and saves | Refused with "A cancelled monthly delivery cannot be changed." |
| AC-6 | The Status filter is Paused | The list shows | Only paused deliveries show |
| AC-7 | A delivery has no bean | The list shows | The Bean column reads "Roaster's choice" |
| AC-8 | Signed out | The list is requested | 401 and no record |
| AC-9 | The Edit dialog is open | The owner tries to change Bags | The field cannot be changed |
| AC-10 | The list shows | The owner looks for Add and Delete | There is neither |
| AC-11 | The owner searches a customer's name | The list shows | Matching deliveries show |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Invalid transition | Leaving Cancelled | Refused with the message in AC-5 |
| Not permitted | Signed out | 401 |
| Not found | Unknown delivery | 404 |
| Upstream failure | The request fails | Alert notice; status unchanged |

**Data touched** — monthly deliveries with private fields: customer, phone, address.

---

**Requirement ORDERS-008 — Overview figures and what is running low**

*As the* owner, *I want to* see at sign-in what needs me today, *so that* I act first on new orders and low stock.

Behaviour:

1. `/admin` ("Overview") shows four figures, each a link to the list it counts: "New orders" (orders with status New; note "to confirm"; to `/admin/orders?status=new`), "Cash to collect" (the total of orders Out for delivery; note "with couriers"; to `/admin/orders?status=out`), "Beans on sale" (the count of On-sale beans; note "<N> sold out" for On-sale beans with 0 bags; to `/admin/products`), "Monthly deliveries" (Active ones; note "active"; to `/admin/subscriptions`).
2. Under them: the panel "Orders" — the five newest orders with search, a Status filter, sortable columns Order, Placed, District, Total, Status, and page controls (5, 20, 50 a page), each row opening its order; and the panel "Running low" — On-sale beans with fewer than 15 bags, fewest first, each a link to its page with "(<N> bags left)", or "Nothing is running low." when none.
3. All the figures come from one request. A figure shows no number until its answer arrives; a failed request shows an alert notice with the server's message and no stale number.
4. The menu's Orders entry carries the count of New orders.
5. Signed-out requests answer 401.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | 3 orders are New | `/admin` shows | "New orders" reads 3 with "to confirm" |
| AC-2 | Two orders Out for delivery total 465000 and 515000 | `/admin` shows | "Cash to collect" reads 980.000 ₫ with "with couriers" |
| AC-3 | 9 beans On sale, 1 of them at 0 bags | `/admin` shows | "Beans on sale" reads 9 with "1 sold out" |
| AC-4 | 2 monthly deliveries are Active, 1 Paused | `/admin` shows | "Monthly deliveries" reads 2 with "active" |
| AC-5 | A new order is placed on the public site | The owner reloads `/admin` | "New orders" is 1 higher |
| AC-6 | The order is moved to Packing | The owner reloads | "New orders" is 1 lower |
| AC-7 | A bean sits at 0 bags only because of one order | The order is cancelled and the owner reloads | That bean's "(0 bags left)" entry in "Running low" is replaced by its returned count and "Beans on sale" shows one fewer "sold out" |
| AC-8 | Beans have 3, 0 and 20 bags | `/admin` shows | "Running low" lists the 0-bag bean then the 3-bag bean with "(0 bags left)" and "(3 bags left)" and not the 20-bag one |
| AC-9 | A draft bean has 2 bags | `/admin` shows | It is not in "Running low" |
| AC-10 | Every On-sale bean has 15 or more | `/admin` shows | "Nothing is running low." |
| AC-11 | The panel shows | The owner presses "New orders" | `/admin/orders?status=new` opens |
| AC-12 | The orders panel shows | The owner picks Status "New" | Only New orders show |
| AC-13 | The orders panel shows | The owner clicks a row | That order opens |
| AC-14 | Signed out | The overview request is sent | 401 |
| AC-15 | The overview request fails | `/admin` shows | An alert notice shows and no figure is a number |
| AC-16 | The overview request is pending | `/admin` shows | The four figures show no number |
| AC-17 | Orders are New | The menu shows | The Orders entry's badge equals the New count |
| AC-18 | The figures are read | The requests are counted | One overview request supplies all four figures and the low-stock list |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Not permitted | Signed out | 401 and the sign-in redirect |
| Empty | No low beans | "Nothing is running low." |
| Boundary | A bean with exactly 15 bags | Not listed; 14 is listed |
| Upstream failure | Request fails | Behaviour 3 |

**Data touched** — counts and sums over orders, beans and monthly deliveries.

### 4.3 Create orders from monthly deliveries automatically

**Requirement ORDERS-009 — Monthly run**

*As the* owner, *I want* every active monthly delivery to appear as an ordinary order on its ship day, *so that* I do not retype them.

Behaviour:

1. The service checks once a day at 06:00 Vietnam time. On any day that is on or after the shop's monthly ship day (the shop's "Monthly delivery goes out on day"), it makes the month's orders for deliveries that have none yet that month. A day before the ship day makes none.
2. A delivery is included when its status is Active and its start date is before the ship day of that month. Paused and Cancelled ones are skipped; a delivery resumed after the ship day waits for next month.
3. Each included delivery becomes one order: status New, payment `cod`, the customer, phone, address and district of the delivery, the note "Monthly delivery <id>", delivery fee 0 and a total equal to the delivery's monthly price. It has one line: the bean's name ("Roaster's choice" when none), the text "<bags> × <size> · <grind> · monthly", quantity 1, unit price equal to the monthly price and the bean's picture (none for the roaster's choice). It takes the next order number.
4. A delivery with a named bean takes bags × 1 (250 g) or × 2 (500 g) from that bean's stock, not below 0; the order is made even when stock is short. Cancelling that order returns only what it took. A roaster's choice takes no stock.
5. A delivery gets at most one order per calendar month (Vietnam time), however many times the check runs or the service restarts.
6. A failure on one delivery does not stop the others; it is tried again the next day.
7. The orders appear under New in `/admin/orders` and in the "New orders" figure with no retyping.
8. Changing the shop's discount or terms later does not change a delivery's monthly price or orders already made.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | Ship day is 5; an Active delivery started 2026-11-01 with monthly 315000 | The check runs on 2026-12-05 06:00 | One order is made with total 315000, fee 0, payment cod, status New |
| AC-2 | The same | The check runs on 2026-12-04 | No order is made |
| AC-3 | The same | The check runs again on 2026-12-05 and on 2026-12-06 | Still one order for December |
| AC-4 | The service restarts on 2026-12-05 after the run | The check runs again | No second order |
| AC-5 | A Paused delivery | The check runs on the ship day | No order is made |
| AC-6 | A Cancelled delivery | The check runs on the ship day | No order is made |
| AC-7 | A delivery started 2026-12-05 | The check runs on 2026-12-05 and 2026-12-06 | No December order; one is made on 2027-01-05 |
| AC-8 | A delivery started 2026-12-04 | The check runs on 2026-12-05 | An order is made |
| AC-9 | The service was down on 2026-12-05 and starts on 2026-12-07 | The check runs | The December orders are made on 2026-12-07 |
| AC-10 | A delivery is Paused on 2026-12-05 and set Active on 2026-12-10 | The check runs on 2026-12-10 | No December order; January's is made on 2027-01-05 |
| AC-11 | A delivery for 2 × Bourbon 250 g with stock 10 | Its order is made | Bourbon has 8 bags |
| AC-12 | A delivery for 1 × 500 g with stock 1 | Its order is made | The order exists and stock is 0 |
| AC-13 | That order is cancelled | The owner confirms | Stock is 1 (only what was taken) |
| AC-14 | A delivery has no bean | Its order is made | The line reads "Roaster's choice" and no stock changes |
| AC-15 | The order is made | The order is read as the owner | Customer, phone, address and district equal the delivery's and the note reads "Monthly delivery <id>" |
| AC-16 | The order is made | The owner opens Orders | The order is listed under New |
| AC-17 | Three Active deliveries and one fails | The check runs | Two orders are made and the third is tried next day |
| AC-18 | The shop's discount changes from 10 to 20 after a delivery was made | The next run happens | The order still totals the delivery's stored monthly price |
| AC-19 | The ship day is 28 | The check runs on the 28th | Orders are made |
| AC-20 | The order is made | Its number is read | It is the next number after the highest existing one |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Duplicate | The check runs twice in a month | One order per delivery per month |
| Partial failure | One delivery fails | Behaviour 6 |
| Downtime | The service was down on the ship day | Behaviour 1: caught up on the next check in the same month |
| Permission | — | Not applicable: no actor starts it by hand |

**Data touched** — monthly deliveries (status, start date, monthly price, bean, size, grind, bags, contact fields), orders, bean stock, the shop's ship day.

## 5. Screens

| Screen | Section in the design | Functions it serves | States that must exist |
|---|---|---|---|
| Bag | `/bag` | ORDERS-003 (hand-off to checkout) | default, empty |
| Check out | `/checkout` | ORDERS-001, ORDERS-003 | default, placing, district message, refusal alert line |
| Order placed | `/order/:id` | ORDERS-002 | default, cancelled, missing |
| Monthly delivery | `/subscribe` | ORDERS-004 | default, sending ("Starting…"), district message, refusal alert line, confirmed |
| Overview | `/admin` | ORDERS-008 | default, figures without numbers while loading, "Nothing is running low.", alert notice |
| Orders | `/admin/orders` | ORDERS-005 | default, loading, empty, empty filtered, alert notice |
| Order | `/admin/orders/:id` | ORDERS-005, ORDERS-006 | default, "Saved." notice, cancel confirmation, record missing, alert notice |
| Monthly deliveries | `/admin/subscriptions` | ORDERS-007 | default, loading, empty, empty filtered, edit dialog, alert notice |

The sending, refusal and alert states are required by the plan items; they reuse the design's disabled button, its alert line and its alert notice and add no layout.

## 6. Non-functional requirements

| Area | Requirement |
|---|---|
| Performance | Placing an order answers within 1 s at p95 with 10 orders at a time on the deployed service |
| Integrity | Stock never goes below 0; two orders for the last bag give one success; an order is saved with its lines and its stock change or not at all |
| Integrity | Order numbers are unique and increase; none is reused |
| Privacy | Customer name, phone, address and note are stored only to deliver; they are returned only to a signed-in owner or admin and never to a customer, a signed-out caller or the confirmation page |
| Time | Order times, start dates and the monthly check use Vietnam time (UTC+7) |
| Localisation | Money is whole đồng shown as 330.000 ₫; messages are in English as in the design |

## 7. Dependencies and assumptions

- **Depends on:** `data` (beans, terms, reading collections); `auth` (sessions, 401 and 403); `admin` (the beans' stock, status and the shop's terms the rules read); Agent Team's site inbox for the owner's notice.
- **Assumption:** the bag line carries its size and grind as data (not only as text) so the order can name them; this is built with `ORDERS-003`.

| Open question | Proposed default | Who decides |
|---|---|---|
| Monthly-delivery orders carry no delivery fee (the customer was quoted the monthly price) | Fee 0; total equals the monthly price | Stakeholder (money) |
| A 500 g bag counts as two units of the "Bags left (250 g)" stock | Yes | Stakeholder (stock) |
| Orders may move only one step at a time | Yes; the owner presses once per step | Stakeholder |
| A delivery resumed after the ship day waits for next month | Yes | Stakeholder |
| The owner can only change a monthly delivery's status, not its bean, size or bags | Yes; to change the bean the customer's old delivery is cancelled and a new one asked for | Stakeholder |
| The plan mentions "orders to deliver" among the overview figures; the design has no such tile | Not shown; "New orders" and "Cash to collect" cover it | Stakeholder |
| Orders and monthly deliveries cannot be deleted | Right; cancel instead, so the record of what was ordered stays | Stakeholder |
| The seeded demo orders count in the figures | See `docs/data/SRS.md` §7 | Stakeholder |

## 8. Traceability

| Plan item | Requirement ids | Test cases |
|---|---|---|
| Place orders and monthly deliveries | ORDERS-001, ORDERS-002, ORDERS-003, ORDERS-004 | `test-cases/place-orders-and-monthly-deliveries.md` |
| Manage orders and monthly deliveries | ORDERS-005, ORDERS-006, ORDERS-007, ORDERS-008 | `test-cases/manage-orders-and-monthly-deliveries.md` |
| Create orders from monthly deliveries automatically | ORDERS-009 | `test-cases/create-orders-from-monthly-deliveries-automatically.md` |
