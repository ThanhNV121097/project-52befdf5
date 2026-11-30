# SRS — Site (public shop and management screens as designed)

Module: `site`
Design: [View the approved design](http://localhost:9403)
Design system: `design/design-system.md`

> Covers the plan item "The site as designed". Behaviour that needs a server
> (saving an order, signing in, editing records) is specified in the `data`,
> `auth`, `admin` and `orders` modules; this file specifies what the customer
> or the owner sees and does on each screen.

## 1. Purpose

Hạt Mộc Roastery sells freshly roasted coffee beans from a small roastery in
District 3, Ho Chi Minh City. This module is the website a customer uses to look
at the beans, narrow them by origin, roast and price, choose a bag size and a
grind, put them in a bag, check out for cash on delivery, ask for a monthly
delivery, read who is behind the roastery and reach it by phone, Zalo, email,
message form or the map. It also carries the screens of the owner's management
area exactly as the owner approved them. Without it the roastery has no shop
front.

## 2. Actors

| Actor | Who they are | What they may do in this module |
|---|---|---|
| Customer | Anyone visiting the site; never has an account | Use every public page: browse, search, filter, fill the bag, check out, ask for a monthly delivery, read, call, message |
| Owner / admin | The roastery's staff, signed in | Open the management screens listed in SITE-012; their behaviour is specified in the `auth`, `admin` and `orders` modules |

## 3. Scope

**In scope** — the functions specified below, by their plan titles:

- The site as designed

**Out of scope**

- Reading records from the database, paging, search and filter on the server — `data` module.
- Signing in and out, session handling — `auth` module.
- Saving edits to beans, origins, reviews, team, questions and terms — `admin` module.
- Saving an order or a monthly delivery, stock and price checks on the server — `orders` module.
- Customer accounts, online card payment, order tracking by login — deliberately not built; the owner chose cash on delivery and "owner and admins only" sign in.
- Photographs of team members — deliberately not shown; the design shows names and roles only.

## 4. Functional requirements

### 4.1 The site as designed

**Requirement SITE-001 — Home page**

*As a* customer, *I want to* see this week's beans, the origins and the monthly delivery from the first screen, *so that* I can start shopping from the home page.

Behaviour:

1. The home page draws its own header across the top of a full-width hero photograph; every other public page draws the header as a row above its content.
2. The hero holds three slides (roaster, pour-over, phin). Each slide shows a headline, a line of text and a button (`hero.slides.N.cta`) that goes to its own address (`/shop`, `/shop?roast=light`, `/shop?roast=dark`). Nothing turns by itself.
3. At the hero's bottom right sit a counter ("1 / 3"), a previous arrow and a next arrow, labelled by `hero.prev` and `hero.next`; they wrap round from the last slide to the first and back.
4. Under the hero are three promise cards (photograph, title, button): "This week's roast" to `/shop`; "Choose a bean" to `/shop/dak-lak-phin-blend`; "Start monthly delivery" to `/subscribe`.
5. The section "Roasted this week" shows up to six live beans, freshest roast first, each as a bean card (SITE-004 behaviour 9), then a button "See all beans" to `/shop`.
6. The section "Beans by origin" shows the origins as a mosaic of photographs: the first large at the left, the next two stacked at its right, the rest in a row beneath. Each shows the origin's name, its region and a button "View beans" that opens `/shop?category=<origin id>`.
7. The monthly delivery band ("Never run out of coffee") shows a photograph and three facts read from the shop's terms: the discount percentage with "off every bag", the ship day with "Leaves the roastery on day … of each month", and "Paid in cash to the courier"; and two buttons, "Ask on Zalo" (opens the owner's Zalo) and "Start monthly delivery" (`/subscribe`).
8. The reviews section ("What regulars say") shows the average rating, the count ("average from N reviews"), a previous and a next arrow, and three reviews at a time (stars, quote, first name, district, bean linked to its page, date). The arrows wrap round.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | The home page is open | The page loads | The hero shows slide 1 with its headline, line and button, and the counter reads "1 / 3" |
| AC-2 | Slide 3 is showing | The customer presses the next arrow | Slide 1 shows and the counter reads "1 / 3" |
| AC-3 | Slide 1 is showing | The customer presses the previous arrow | Slide 3 shows and the counter reads "3 / 3" |
| AC-4 | The home page is open | The customer presses the hero button | The customer lands on the slide's address |
| AC-5 | The home page is open | The customer looks at "Roasted this week" | At most six beans show, all live, newest roast date first |
| AC-6 | The home page is open | The customer presses an origin's "View beans" | The Beans page opens with only that origin ticked |
| AC-7 | The shop's terms say discount 10 and ship day 5 | The customer looks at the monthly band | "10%" and "5" show beside "off every bag" and "Leaves the roastery on day … of each month" |
| AC-8 | The home page is open | The customer presses "Start monthly delivery" in the band | The Monthly delivery page opens |
| AC-9 | There are more than three reviews | The customer presses the reviews next arrow | The next three reviews show; at the last page it wraps to the first |
| AC-10 | The home page is open | The customer looks at the three promise cards | Each shows its photograph, title and button and opens its own address |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| No origins | The origins list is empty | The origins section is not drawn |
| No beans | No live bean exists | The "Roasted this week" section is not drawn |
| No reviews | The reviews list is empty | The reviews section is not drawn |
| Permission | — | Not applicable: the home page is public and has no roles |

**Data touched** — reads beans (live only), origins, reviews and the shop's terms; writes nothing.

---

**Requirement SITE-002 — Header, navigation and search entry**

*As a* customer, *I want to* move between pages, search the beans and see my bag count from every page, *so that* I am never stuck.

Behaviour:

1. The header shows the bean mark and the name "Hạt Mộc Roastery" (link to `/`), and from 1024 px wide the links Beans (`/shop`), Monthly delivery (`/subscribe`), Our story (`/about`), Contact (`/contact`).
2. At the right: a search button (label `header.search`), an account icon labelled "Owner sign-in" (to `/admin`; from 1024 px wide only), and a bag button (label `header.bag`) with a count badge when the bag holds at least one bag of coffee.
3. Below 1024 px a menu button opens a panel with the four links, "Your bag" (`/bag`) and "Owner sign-in".
4. The search button opens a search row (full screen on a phone, a bar under the header on a desktop) with the input focused, the placeholder "Search beans, origins or flavours", a "Search" button and a close button labelled "Close search". Submitting a non-empty term opens `/shop?q=<term>`; submitting an empty term opens `/shop`.
5. The bag button opens the bag drawer (SITE-006 behaviour 5).

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | Any public page at 1280 px width | The page loads | The four nav links, search, account and bag controls are visible |
| AC-2 | Any public page at 390 px width | The customer presses the menu button | The panel lists Beans, Monthly delivery, Our story, Contact, Your bag and Owner sign-in |
| AC-3 | Search is open | The customer types "jasmine" and presses Search | `/shop?q=jasmine` opens and the page says "Results for “jasmine”" |
| AC-4 | Search is open | The customer submits with nothing typed | `/shop` opens |
| AC-5 | Search is open | The customer presses "Close search" | The search row closes and nothing navigates |
| AC-6 | The bag holds 3 bags of coffee | Any page loads | The bag button shows a badge reading 3 |
| AC-7 | The bag is empty | Any page loads | The bag button shows no badge |
| AC-8 | Any public page | The customer presses the account icon | `/admin` opens (the sign-in gate of the `auth` module handles it) |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| — | — | Not applicable: the header has one appearance per breakpoint and no failure state in the approved design |

**Data touched** — reads the bag (kept in the visitor's browser); writes nothing.

---

**Requirement SITE-003 — Footer, call and Zalo buttons, the owner's details**

*As a* customer, *I want to* find the roastery's address, hours, phone, Zalo and email on every page and call or message with one tap, *so that* I can reach the owner.

Behaviour:

1. Every public page ends with the cream footer: the mark and name, the line `footer.line`, a Zalo button, the list "Origins" (one link per origin to `/shop?category=<id>`), the list "Help" (Monthly delivery, Our story, Contact us, Your bag, Owner sign-in), and "Visit" with the address, the opening hours, the phone as a `tel:` link and the email as a `mailto:` link; at its foot the photo credits.
2. The owner's details are exactly: phone `0912345678`, Zalo `0912345678`, email `hello@hatmoc.vn`, address `45 Trần Quốc Thảo, Phường 7, Quận 3, TP.HCM`, hours `7:00–19:00, thứ Hai đến thứ Bảy`. No other contact detail appears anywhere on the site.
3. Below 1024 px two round buttons are fixed at the bottom right of every public page: Zalo (opens `https://zalo.me/0912345678` in a new tab, label "Message us on Zalo") and Call (`tel:0912345678`, label "Call us"). They are not drawn from 1024 px wide. The footer leaves room so the buttons never cover its last line.
4. A button is drawn only when its number exists in the content.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | Any public page | The customer scrolls to the footer | The address, hours, phone and email read exactly as in behaviour 2 |
| AC-2 | The footer is shown | The customer presses the phone | The link target is `tel:0912345678` |
| AC-3 | The footer is shown | The customer presses the email | The link target is `mailto:hello@hatmoc.vn` |
| AC-4 | Any public page at 390 px width | The page loads | Two round buttons, Zalo and Call, are fixed at the bottom right |
| AC-5 | The Call button is shown | The customer presses it | The link target is `tel:0912345678` |
| AC-6 | The Zalo button is shown | The customer presses it | `https://zalo.me/0912345678` opens in a new tab |
| AC-7 | Any public page at 1280 px width | The page loads | The two round buttons are not drawn |
| AC-8 | Any public page at 390 px width | The customer scrolls to the end | The last footer line is not covered by the buttons |
| AC-9 | The footer is shown | The customer looks at "Origins" | One link per origin shows and opens that origin's beans |
| AC-10 | The footer is shown | The customer presses "Owner sign-in" | `/admin` opens |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Missing number | The phone or the Zalo number is empty in the content | That button, and only that button, is not drawn |

**Data touched** — reads the origins and the site's contact content; writes nothing.

---

**Requirement SITE-004 — Beans page: filters, search, sort and more**

*As a* customer, *I want to* narrow the beans by origin, roast, process and price, search them and sort them, *so that* I find the right bag.

Behaviour:

1. The page shows a breadcrumb (home icon, "Beans", and the origin's name when exactly one origin is ticked), a centred h1 "This week's beans" (the origin's name instead, with the origin's one-line text, when exactly one origin is ticked), and the count of beans matching with "beans".
2. Three roast chips (Light, Medium, Dark), each with a coloured dot; pressing a chip filters to that roast, pressing it again clears it.
3. A search box (placeholder "Search beans or flavours") with a "Search" button; submitting filters to beans whose name, one-line fact, description, flavour notes, variety or producer contain the words, ignoring case and accents, and the line "Results for “term”" shows.
4. A sort control (label "Sort") with Freshest roast (default), Price low to high, Price high to low.
5. A filter rail: Origin (one checkbox per origin), Process (Washed, Natural, Honey), and "Price of a 250 g bag" as three bands — under 150.000 ₫, 150.000 ₫ to 250.000 ₫, from 250.000 ₫. Ticking several boxes in one group shows beans matching any of them; different groups combine with "and". A group with fewer than two options is not drawn. A "Show every bean" link clears all choices when any is active. Below 1024 px the rail is folded behind a "Filters" button.
6. Every choice (roast, origin, process, price band, search term, sort) lives in the address, so a filtered list is a link that reopens the same list.
7. Only live beans are listed. Beans show nine at a time; "Show more beans" appends the next nine and is not drawn when there are no more.
8. When nothing matches, a panel shows "No bean matches that", the hint "Try another roast or origin, or clear the filters to see every bean." and a "Show every bean" button that clears all choices.
9. A bean card shows the photograph (the second picture on hover), name, the 250 g price, the origin as a small tag, the flavour notes joined by " · ", the roast scale, and the pair "Add to bag" (adds one 250 g whole-bean bag) and "Buy now" (adds it and opens `/checkout`). A sold-out bean (0 bags left) shows one "Sold out" button to its page instead of the pair.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | `/shop` is open | The customer presses the Light chip | The address carries `roast=light`, the chip is pressed and only light roasts list |
| AC-2 | The Light chip is pressed | The customer presses it again | The roast choice clears and every live bean lists |
| AC-3 | `/shop` is open | The customer ticks two origins | Beans from either origin list; the count equals their sum |
| AC-4 | An origin and a roast are chosen | The list shows | Only beans of that origin and that roast show |
| AC-5 | `/shop` is open | The customer types "ethiopia" and presses Search | Only beans matching in name, fact, description, notes, variety or producer show, and "Results for “ethiopia”" shows |
| AC-6 | A bean's note reads "Jasmine" | The customer searches "JASMINE" | That bean is listed |
| AC-7 | A bean's name contains "Đắk" | The customer searches "dak" | That bean is listed |
| AC-8 | `/shop` is open | The customer chooses "Price, low to high" | The cards run from the lowest 250 g price up |
| AC-9 | `/shop` is open | The customer ticks "Under 150.000 ₫" | Only beans whose 250 g price is below 150.000 ₫ show |
| AC-10 | `/shop` is open | The customer ticks "From 250.000 ₫" | Only beans whose 250 g price is 250.000 ₫ or more show |
| AC-11 | More than nine live beans exist | The page loads | Nine cards show and "Show more beans" shows |
| AC-12 | Nine cards show with more beans left | The customer presses "Show more beans" | The next beans are added under the first nine and the count does not change |
| AC-13 | A draft bean exists | `/shop` loads | The draft bean is not listed and not counted |
| AC-14 | No bean matches the choices | The list shows | "No bean matches that", the hint and the "Show every bean" button show |
| AC-15 | The empty panel shows | The customer presses "Show every bean" | All choices clear and every live bean lists |
| AC-16 | Filters are chosen | The customer copies the address and opens it in a new tab | The same choices are active |
| AC-17 | A bean has 0 bags left | Its card shows | One "Sold out" button replaces "Add to bag" and "Buy now" |
| AC-18 | A bean card shows | The customer presses "Buy now" | The bag holds one 250 g whole-bean bag of it and `/checkout` opens |
| AC-19 | A bean card shows | The customer presses "Add to bag" | The bag count rises by 1 and the page stays |
| AC-20 | The screen is 390 px wide | The customer presses "Filters" | The origin, process and price groups open |
| AC-21 | One origin is ticked | The page loads | The h1 is the origin's name and the breadcrumb ends with it |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Empty result | No bean matches | The empty panel of behaviour 8 |
| Loading | The first page of beans is being fetched | No cards and no empty panel show until the answer arrives |
| Upstream failure | The beans cannot be fetched | The design draws no error state; see the open question in §7 |

**Data touched** — reads beans (live), origins; writes the bag (browser).

---

**Requirement SITE-005 — Bean page**

*As a* customer, *I want to* see everything about one bean, choose the bag size and grind, and add it to my bag, *so that* I order exactly what I want.

Behaviour:

1. Breadcrumb: "Beans", the origin (link), the bean's name. Left: the picture gallery (up to three pictures: photograph, second, third).
2. Right, top to bottom: tags with the origin and region and the process; the price of the chosen size (large) above the name (h1) and the one-line fact; the rating (stars, average, "N reviews" or "1 review") only when the bean has reviews; the roast scale; "Roasted on" with the roast date; the flavour notes joined by " · "; the Bag size chips (250 g, 500 g, each showing its own price); the grind chips (Whole bean, Phin, Pour-over, Espresso; default Whole bean); the stock line; a quantity stepper; "Add to bag" and "Buy now"; and a box with "Delivered across inner HCMC in" the delivery time, "Pay the courier in cash" and "Free delivery from" the free-delivery amount.
3. Changing the size changes the price shown at once to that size's price. Default size 250 g, quantity 1.
4. Quantity runs from 1 to the smaller of 10 and the stock; it cannot go below 1 or above that.
5. Stock line: 0 bags left shows "Sold out — back after the next roast" with "We roast on" and the roast days; 1 to 9 left shows "Only a few bags left"; 10 or more shows "Fresh from this week's roast". When sold out, "Add to bag" and "Buy now" are disabled.
6. "Add to bag" puts the chosen quantity of that size and grind into the bag and the button reads "In your bag" with a check; "Buy now" does the same and opens `/checkout`. A bag line is named with the size and grind, e.g. "500 g · Phin", and priced at that size's price.
7. Under the first screen: "The figures" row (altitude, variety, process, roast, roasted on; a figure with no value is not drawn) and "Grown by" with the producer; then five tabs: About this bean, How we brew it (the "Best for" tags and the recipe), Keeping it fresh, Delivery and payment (cut-off, cancelling and sold-out terms), Reviews (N) listing that bean's reviews or "No one has reviewed this bean yet."
8. "More from this week's roast": three other live beans as cards; not drawn when fewer than three.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | The Cầu Đất Bourbon page is open | The page loads | The price shows its 250 g price and the size chip 250 g is selected |
| AC-2 | The page is open | The customer presses 500 g and Phin | The price reads 330.000 ₫ (the bean's 500 g price) and the Phin chip is selected |
| AC-3 | 500 g and Phin are chosen | The customer presses "Add to bag" | The bag has a line "500 g · Phin" priced at the 500 g price and the button reads "In your bag" |
| AC-4 | The page is open | The customer presses "Buy now" | The bag gains the line and `/checkout` opens |
| AC-5 | The bean has 12 bags | The page loads | The stock line reads "Fresh from this week's roast" |
| AC-6 | The bean has 4 bags | The page loads | The stock line reads "Only a few bags left" |
| AC-7 | The bean has 0 bags | The page loads | "Sold out — back after the next roast" shows with the roast days and both buttons are disabled |
| AC-8 | The bean has 3 bags | The customer presses the stepper's plus five times | The quantity stops at 3 |
| AC-9 | The quantity is 1 | The customer presses the minus | The quantity stays 1 |
| AC-10 | The bean has no reviews | The page loads | No stars show beside the roast and the Reviews tab reads "(0)" |
| AC-11 | The bean has 2 reviews | The customer opens the Reviews tab | Both reviews list with stars, text, name, district and date |
| AC-12 | The page is open | The customer looks under the buy buttons | "Delivered across inner HCMC in", "Pay the courier in cash" and "Free delivery from" with the amount show |
| AC-13 | The bean has no altitude | The page loads | The altitude figure is not drawn and the others are |
| AC-14 | The page is open | The customer opens each of the five tabs | Each shows its own content |
| AC-15 | `/shop/unknown-id` is opened | The page loads | "That bean is not on the shelf any more." and the button "See this week's beans" show |
| AC-16 | The page is open | The customer presses the origin tag | `/shop?category=<origin id>` opens |
| AC-17 | The bean has 3 or more other live beans | The page loads | Three cards show under "More from this week's roast" and none is this bean |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Not found | The id matches no bean | The missing state of AC-15 |
| Draft bean | The id belongs to a draft bean | Treated as not found for a customer (the `data` module does not serve it publicly) |
| Boundary | Quantity at 1 and at the maximum | Held by the stepper (AC-8, AC-9) |

**Data touched** — reads one bean, origins, that bean's reviews, shop terms, other live beans; writes the bag (browser).

---

**Requirement SITE-006 — Bag page and bag drawer**

*As a* customer, *I want to* review and change what is in my bag and see what I will pay the courier, *so that* I can check out with confidence.

Behaviour:

1. The bag is kept in the visitor's browser and survives a reload. A line is identified by bean, size and grind; adding the same bean, size and grind again increases that line's quantity.
2. The Bag page shows the heading "Your bag" with the number of bags, the line "Check the sizes and grinds, then check out. You pay the courier in cash when it arrives.", and each line: picture, name (link to the bean), size and grind, unit price, a quantity stepper (1 to 10), the line total and a remove button labelled "Remove <name>".
3. At the right on the cream: "Beans" (subtotal), "Delivery" (the fee, or "Free" when the subtotal is at or above the free-delivery amount), a progress bar with "<amount> more for free delivery" (or "Free delivery on this order" once reached), "To pay on delivery" (total, large), the buttons "Keep browsing" (`/shop`) and "Check out" (`/checkout`), and "Cash on delivery".
4. When the bag is empty the heading reads "Your bag is empty", the line "Here is what came out of the roaster this week." and three live beans as cards, with a button "See all beans".
5. The drawer opened from the header has the title "Your bag", each line with picture, name, size and grind, line total, a stepper and a remove button, then "Beans" with the subtotal and a "Check out" button to `/checkout`; when empty it shows "Your bag is empty" and no button. A close button closes it.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | The bag holds a line | The page reloads | The line is still there |
| AC-2 | The bag holds Bourbon 500 g Phin ×1 | The customer adds Bourbon 500 g Phin again | One line shows with quantity 2 |
| AC-3 | The bag holds Bourbon 500 g Phin and Bourbon 250 g Phin | The Bag page shows | Two separate lines show |
| AC-4 | The subtotal is 300.000 ₫ and the terms are fee 25.000 ₫, free from 500.000 ₫ | The Bag page shows | Delivery 25.000 ₫, "200.000 ₫ more for free delivery", total 325.000 ₫ |
| AC-5 | The subtotal is 550.000 ₫ | The Bag page shows | Delivery reads "Free", the bar is full and "Free delivery on this order" shows |
| AC-6 | A line's quantity is 10 | The customer presses plus | The quantity stays 10 |
| AC-7 | A line shows | The customer presses its remove button | The line disappears and the totals update |
| AC-8 | The last line is removed | The page updates | "Your bag is empty", the sentence and three beans show |
| AC-9 | The Bag page shows lines | The customer presses "Check out" | `/checkout` opens |
| AC-10 | The Bag page shows lines | The customer presses "Keep browsing" | `/shop` opens |
| AC-11 | The drawer is open with lines | The customer presses "Check out" | The drawer closes and `/checkout` opens |
| AC-12 | The drawer is open and the bag empty | The drawer shows | "Your bag is empty" shows and there is no Check out button |
| AC-13 | The Bag page shows | The customer looks at the cream box | "Cash on delivery" shows under the buttons |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Empty bag | No lines | The empty state of behaviour 4 |
| Browser storage refused | The browser blocks storage | The bag lasts until the page is closed |
| Boundary | Quantity 1 and 10 | Held by the stepper; no line goes below 1 or above 10 |

**Data touched** — bag lines (bean id, name, size, grind, unit price, quantity, picture) in the browser; reads shop terms and three live beans.

---

**Requirement SITE-007 — Check out page**

*As a* customer, *I want to* give my name, phone, address and district and see that I pay cash on delivery, *so that* the roastery can deliver to me.

Behaviour:

1. Heading "Check out" with the line "We deliver across inner HCMC and you pay the courier in cash when the bag arrives."
2. The form has three numbered groups. 1 "Who it is for": "Your name" and "Phone number", both required. 2 "Where it goes": "Street address" (required), "District" (a choice from the districts the shop delivers to, placeholder "Choose your district"), "Anything we should know" (optional, with the hint "A floor, a gate code, a time that suits you."). 3 "How you pay": one marked option "Cash on delivery" with "Pay the courier in cash when your bag arrives. Nothing is paid on this page." and the line "We call or message you on Zalo to confirm, then pack your order."
3. A hidden field named `website` is never shown to a person.
4. Two buttons: "Back to bag" (`/bag`) and "Place order"; while placing, the button reads "Placing…" and is disabled. It is also disabled when the bag has no lines.
5. If the customer presses "Place order" without choosing a district, the form shows "Choose your district so we know we can reach you." and nothing is sent.
6. At the right on the cream: "Your order" with each line (picture, a quantity badge, name, size and grind, line total), then the bag summary (SITE-006 behaviour 3 without the buttons) and "Delivered in <delivery time> · <order cut-off>".
7. With an empty bag the summary shows "Your bag is empty." and a link "See all beans".
8. What happens when the order is placed (saving, refusals, landing on the order page) is specified in `ORDERS-001` and `ORDERS-003`.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | The bag holds lines | `/checkout` opens | The three groups, their labels and the single "Cash on delivery" option show |
| AC-2 | The form shows | The customer opens the district choice | Exactly the districts of the shop's terms are offered |
| AC-3 | Name is empty | The customer presses "Place order" | The browser's required-field message shows on the name field and nothing is sent |
| AC-4 | All fields are filled but no district chosen | The customer presses "Place order" | "Choose your district so we know we can reach you." shows and nothing is sent |
| AC-5 | The bag holds lines | `/checkout` opens | The right column lists each line with a quantity badge and the totals |
| AC-6 | The bag is empty | `/checkout` opens | "Your bag is empty.", the link "See all beans" show and "Place order" is disabled |
| AC-7 | The form shows | The customer presses "Back to bag" | `/bag` opens |
| AC-8 | The form shows | The customer looks under "Anything we should know" | The hint "A floor, a gate code, a time that suits you." shows |
| AC-9 | The form shows | The customer looks at group 3 | "We call or message you on Zalo to confirm, then pack your order." shows |
| AC-10 | The right column shows | The customer looks under the totals | "Delivered in" with the delivery time and the order cut-off shows |
| AC-11 | The form shows | A person looks at the page | No field named `website` is visible |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Invalid input | A required field is empty | The browser's required-field message; nothing is sent |
| Invalid input | No district | The district message of behaviour 5 |
| Empty bag | No lines | Behaviour 7; the submit button is disabled |
| Server refusal | The server refuses the order | Specified in `ORDERS-003` |

**Data touched** — reads the bag, shop terms; fields entered: name, phone, address, district, note.

---

**Requirement SITE-008 — Order placed page**

*As a* customer, *I want to* see my order, where it is now and how to ask about it, *so that* I know it was received.

Behaviour:

1. The head shows a check icon and "Order HM-1048 is in" (the order number in capitals) with the line "We will call or message you on Zalo to confirm, then pack it."
2. Four steps are drawn in a row — Received, Packing, Out for delivery, Delivered — with every step up to the order's current one highlighted.
3. "What you ordered" lists each line with picture (link to the bean), name, size and grind, "quantity × unit price" and the line total.
4. The cream panel shows Placed (date and time), "Going to" (district), "Arrives in" (the delivery time), Payment ("Cash on delivery"), Beans (subtotal), Delivery ("Free" when 0) and "To pay the courier" (total, large); then "Questions about this order?" with "Call or message us on Zalo with your order number." and the buttons "Call us" and "Message on Zalo".
5. It never shows the customer's name, phone, address or note.
6. For a cancelled order the icon is an info icon, the heading reads "Order HM-…" without "is in", the line reads "This order was cancelled. Nothing is owed." and the four steps are not drawn.
7. At the foot a photograph band "A bag every month, without ordering again" with the button "Start monthly delivery" (`/subscribe`).
8. An unknown order id shows "We could not find that order." and a button "Back to the beans".

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | Order hm-1048 has status Packing | `/order/hm-1048` opens | "HM-1048" shows in the heading and the steps Received and Packing are highlighted, the other two are not |
| AC-2 | The order has two lines | The page shows | Each line shows picture, name, size and grind, quantity × unit price and line total |
| AC-3 | The order has delivery fee 0 | The page shows | Delivery reads "Free" |
| AC-4 | The page shows | The customer looks at the summary | Placed, Going to, Arrives in, Payment "Cash on delivery", Beans and "To pay the courier" show |
| AC-5 | The order has customer "Lan" and address "12 Lý Chính Thắng" | The page shows | Neither the name, the phone, the address nor the note appears anywhere |
| AC-6 | The order is cancelled | The page shows | "This order was cancelled. Nothing is owed." shows and the steps do not |
| AC-7 | The page shows | The customer presses "Call us" | The link target is `tel:0912345678` |
| AC-8 | The page shows | The customer presses "Message on Zalo" | `https://zalo.me/0912345678` opens |
| AC-9 | The page shows | The customer presses "Start monthly delivery" | `/subscribe` opens |
| AC-10 | `/order/hm-0000` matches no order | The page loads | "We could not find that order." and "Back to the beans" show |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Not found | The id matches no order | Behaviour 8 |
| Privacy | The order has private fields | They are never drawn (behaviour 5) |

**Data touched** — reads one order's status, placed time, district, lines, subtotal, delivery fee, total and payment; shop terms.

---

**Requirement SITE-009 — Monthly delivery page**

*As a* customer, *I want to* build a monthly bag and see its price, *so that* coffee reaches me every month without ordering again.

Behaviour:

1. A photograph band with the h1 "The same good coffee, every month", a button "Build your delivery" (scrolls to the builder) and, when the discount is above 0, a box "<discount>% off every bag".
2. The builder "Build your monthly bag": Bean (a choice with "Roaster's choice" first, then the live beans that have bags left; under it either "A different bean each month, picked by our head roaster." or the chosen bean's flavour notes), Bag size chips (250 g, 500 g, each with its price), Grind chips (Whole bean, Phin, Pour-over, Espresso), a "Bags a month" stepper (1 to 6, default 2) and the group "Where it goes": name, phone, street address, district. Defaults: Roaster's choice, 250 g, Phin.
3. The aside shows "A month" with the monthly price (large) and, when the discount is above 0, "instead of <price before discount> · <discount>% off"; a list "<bags> × <size> · <grind>", "Leaves the roastery on day <ship day> of each month" and "Cash on delivery"; and the buttons "Ask on Zalo" and "Start my delivery".
4. The price shown is the bag price of the chosen size × bags, minus the discount, rounded to the nearest 1.000 ₫; for "Roaster's choice" the bag price is the average price of that size over the live beans, rounded to the nearest 1.000 ₫. It recalculates as each choice changes.
5. Pressing "Start my delivery" without a district shows "Choose your district so we know we can reach you." and nothing is sent. While sending, the submit is disabled and reads "Starting…".
6. After the request is accepted the form is replaced by a card with a check, "Your monthly delivery is set", "We will call to confirm before the first bag leaves the roastery.", the monthly price and a button "Back to the beans" (`/shop`). The server's behaviour is specified in `ORDERS-004`.
7. Under the builder, "How it works" shows four steps (Choose once, We roast and deliver, Pay at the door, Pause any time) and the shop's pausing-and-cancelling rules text.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | The page opens | The page loads | Roaster's choice, 250 g, Phin and 2 bags are selected |
| AC-2 | Discount 10, Bourbon 250 g price 175.000 ₫, 2 bags | The customer chooses Bourbon | "A month" reads 315.000 ₫ and "instead of 350.000 ₫ · 10% off" shows |
| AC-3 | The customer chose 500 g | The size changes | The price recalculates at once from the 500 g price |
| AC-4 | Bags is 6 | The customer presses plus | Bags stays 6 |
| AC-5 | The discount is 0 | The page loads | No "instead of" line and no discount box show |
| AC-6 | A bean has 0 bags left | The bean choice opens | That bean is not offered |
| AC-7 | No district is chosen | The customer presses "Start my delivery" | The district message shows and nothing is sent |
| AC-8 | The shop ship day is 5 | The page loads | "Leaves the roastery on day 5 of each month" shows beside the price |
| AC-9 | The page loads | The customer looks below the builder | "How it works" shows four steps and the shop's rules text |
| AC-10 | The page loads | The customer presses "Ask on Zalo" | `https://zalo.me/0912345678` opens |
| AC-11 | The request is accepted | The page updates | The confirmation card shows with the monthly price and "Back to the beans" |
| AC-12 | The page loads | The customer presses "Build your delivery" | The page scrolls to the builder |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Invalid input | Name, phone or address empty | The browser's required-field message; nothing sent |
| Invalid input | No district | Behaviour 5 |
| Boundary | Bags 1 and 6 | Held by the stepper |
| Server refusal | The server refuses the request | Specified in `ORDERS-004` |

**Data touched** — reads live beans, shop terms; fields entered: bean, size, grind, bags, name, phone, address, district.

---

**Requirement SITE-010 — Our story page**

*As a* customer, *I want to* learn who roasts my coffee and what other customers say, *so that* I can trust the roastery.

Behaviour:

1. A photograph band with h1 "A roastery the size of a shop front", the "Roasting since" year and a button "Shop the beans".
2. "Why we roast": the two story paragraphs beside a photograph.
3. "The roastery in figures": roasting-since year, beans on the shelf this week (the count of live beans), kilos roasted a week, and the average customer rating to one decimal.
4. "From green bean to your door": five steps (Buy, Roast, Taste, Grind, Deliver).
5. "Who roasts your coffee": one card per team member with name, role, one line and "With us since <year>" when known; no photographs.
6. "What customers say": up to six reviews (stars, quote, name, district, date) and a button "Shop the beans".

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | `/about` opens | The page loads | The h1 "A roastery the size of a shop front" and the founding year show |
| AC-2 | 9 beans are live | The figures show | "Beans on the shelf this week" reads 9 |
| AC-3 | Reviews average 4.8 | The figures show | The rating reads 4.8 |
| AC-4 | The team has four members | The page loads | Four cards show with name, role, line and, where known, "With us since" |
| AC-5 | The page loads | The customer looks at the team cards | No photograph of a person shows |
| AC-6 | More than six reviews exist | The page loads | Six reviews show |
| AC-7 | The page loads | The customer looks at the process | Five steps numbered 1 to 5 show |
| AC-8 | The page loads | The customer presses "Shop the beans" | `/shop` opens |
| AC-9 | The shop terms change the founding year | The page reloads | The new year shows |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| No team | The team list is empty | The team section is not drawn |
| No reviews | The reviews list is empty | The reviews section is not drawn |

**Data touched** — reads team, reviews, live bean count, shop terms.

---

**Requirement SITE-011 — Contact page: call, Zalo, email, address, hours, map, message form, questions**

*As a* customer, *I want to* call, message, write or visit the roastery, *so that* I get an answer.

Behaviour:

1. A photograph band with h1 "Find us on Trần Quốc Thảo", the hours box ("Open: 7:00–19:00, thứ Hai đến thứ Bảy") and the buttons "Call us" (`tel:0912345678`) and "Message on Zalo" (`https://zalo.me/0912345678`, new tab).
2. "Ways to reach us": five rows each with icon, label and value — Phone with "Call us", Zalo with "Message on Zalo", Email with "Write to us" (`mailto:hello@hatmoc.vn`), "Roastery and shop" (the address) with "Get directions" (a Google Maps search for the address, new tab), and Open (the hours).
3. Beside them, on cream, "Send us a message" with the line "About an order, a bean, or wholesale for your café." and the message form: "Your name" (required), "Phone or email" (required), "Your message", a hidden `website` field, and "Send message".
4. The form has these states: idle; sending (the button reads "Sending…" and is disabled); sent (the form is replaced by "Thank you — we have your message and will answer the same day."); failed (a line with the reason, or "The message could not be sent. Please try again, or call us.", above the button). When the site's inbox is not connected, the line "This form is not connected yet — call or message us on Zalo instead." shows. A message sent reaches the owner in Agent Team, where the owner reads it.
5. "Where we are": a map of the address, an address card with the hours and a button "Get directions".
6. "Questions we hear most": the questions as an expanding list; each opens to its answer. Not drawn when there are no questions.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | `/contact` opens | The page loads | The five rows show phone, Zalo, email, address and hours exactly as in SITE-003 behaviour 2 |
| AC-2 | The page shows | The customer presses "Call us" in the band | The link target is `tel:0912345678` |
| AC-3 | The page shows | The customer presses "Message on Zalo" | `https://zalo.me/0912345678` opens in a new tab |
| AC-4 | The page shows | The customer presses "Write to us" | The link target is `mailto:hello@hatmoc.vn` |
| AC-5 | The page shows | The customer presses "Get directions" | A Google Maps search for the address opens in a new tab |
| AC-6 | The page shows | The customer looks at "Where we are" | A map of the address, the address and the hours show |
| AC-7 | The form is empty | The customer presses "Send message" | The browser's required-field message shows on "Your name" and nothing is sent |
| AC-8 | Name and "Phone or email" are filled | The customer presses "Send message" | The button reads "Sending…" and is disabled until the answer |
| AC-9 | The message is accepted | The answer arrives | The thank-you sentence replaces the form |
| AC-10 | The message is refused | The answer arrives | A line with the reason shows above the button and the typed text is kept |
| AC-11 | The site's inbox is not connected | The page loads | The "not connected yet" line shows |
| AC-12 | A bot fills the hidden `website` field | The form is submitted | No message reaches the owner |
| AC-13 | Three questions exist | The customer opens one | Its answer shows |
| AC-14 | A customer sends a message | The owner opens Agent Team | The message with the name, the phone or email and the text is there |
| AC-15 | The page shows | The customer looks at the band | "Open: 7:00–19:00, thứ Hai đến thứ Bảy" shows |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Invalid input | Name or "Phone or email" empty | Browser's required-field message; nothing sent |
| Upstream failure | The inbox refuses or is unreachable | The failed state of behaviour 4; the typed text is kept |
| Spam | The hidden field is filled | No message is sent to the owner |
| No questions | The list is empty | The questions section is not drawn |

**Data touched** — fields sent: name, reply-to (phone or email), message, page address; reads the questions.

---

**Requirement SITE-012 — Management screens exist as designed**

*As the* owner, *I want* every management screen of the approved design to be reachable, *so that* the `auth`, `admin` and `orders` modules have their screens.

Behaviour:

1. These routes exist: `/admin/sign-in`; and behind sign-in `/admin` (Overview), `/admin/orders`, `/admin/orders/:id`, `/admin/subscriptions`, `/admin/products`, `/admin/products/:id`, `/admin/kinds` (Origins), `/admin/reviews`, `/admin/team`, `/admin/faqs` (Questions), `/admin/settings` (Delivery and terms).
2. Every management page except sign-in sits in one shell: a menu at the left in four groups (Overview; Sales — Orders with a badge counting new orders, Monthly deliveries; Catalogue — Beans, Origins; Site — Reviews, Team, Questions, Delivery and terms), the page title and its buttons at the top, and at the foot of the menu the signed-in name, a detail line and a "Sign out" button.
3. Sign-in is a split screen: the form at the left under the bean mark and the name, the roaster photograph at the right (above the form on a phone). Its title is "Welcome back", with the line "Sign in to update beans, prices and roast dates, and to see the orders." and the note "Only the owner and admins have an account."
4. List screens (Orders, Monthly deliveries, Beans, Origins, Reviews, Team, Questions) show a search box and filters, a table with sorting and page controls, an "Add" button (not on Orders), a row menu with Edit and Delete, and the empty states "Nothing here yet" or "Nothing matches those filters". Record screens show a breadcrumb, the fields grouped on tabs, "Delete" and "Save changes". Delivery and terms is one form of panels with "Save changes". The behaviour behind them is specified in `AUTH-001`, `ADMIN-001` to `ADMIN-006` and `ORDERS-005` to `ORDERS-008`.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | The visitor is signed out | `/admin/sign-in` opens | The split screen with the title, line, note, email and password fields and "Sign in" shows |
| AC-2 | The owner is signed in | Each management route is opened | Each renders inside the shell with its title |
| AC-3 | The shell shows | The owner looks at the menu | The four groups and their entries show, in that order |
| AC-4 | Three orders are new | The shell shows | The Orders entry carries a badge reading 3 |
| AC-5 | A list screen shows | The owner looks at it | Search, filters, sortable columns, page controls, row menu and, except on Orders, "Add" show |
| AC-6 | A record screen shows | The owner looks at it | Breadcrumb, tabs, "Delete" and "Save changes" show |
| AC-7 | The screen is 390 px wide | The shell shows | The menu is folded behind the sidebar trigger |
| AC-8 | The owner is signed in | The owner looks at the foot of the menu | The name, a detail line and a "Sign out" button show |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Unknown record | A record screen's id matches nothing | "This record is not here" with "It may have been deleted since the link was made." and "Back to the list" |
| Empty list | A list has no rows | "Nothing here yet", with "Add" where the list has one |
| Empty filtered list | Filters match nothing | "Nothing matches those filters", "Clear a filter to see more." and "Clear filters" |

**Data touched** — none beyond what each management function reads.

## 5. Screens

| Screen | Section in the design | Functions it serves | States that must exist |
|---|---|---|---|
| Home | `/` | SITE-001, SITE-002, SITE-003 | default |
| Beans | `/shop` | SITE-004 | default, empty ("No bean matches that") |
| Bean | `/shop/:id` | SITE-005 | default, sold out, missing |
| Bag | `/bag` | SITE-006 | default, empty |
| Bag drawer | header bag button | SITE-006 | default, empty |
| Check out | `/checkout` | SITE-007 | default, empty bag, placing, district message |
| Order placed | `/order/:id` | SITE-008 | default, cancelled, missing |
| Monthly delivery | `/subscribe` | SITE-009 | default, district message, sending, confirmed |
| Our story | `/about` | SITE-010 | default |
| Contact | `/contact` | SITE-003, SITE-011 | default, sending, sent, failed, offline line |
| Sign in | `/admin/sign-in` | SITE-012, AUTH-001 | default, email message |
| Management shell and lists | `/admin/*` | SITE-012 | default, empty, empty filtered, record missing |

## 6. Non-functional requirements

| Area | Requirement |
|---|---|
| Responsive | Every public page works from 320 px wide upward with no horizontal page scroll; the header menu, filters and contact buttons change at 1024 px |
| Accessibility | Every control is reachable by keyboard; every input has a visible label; icon buttons carry a text label; body text contrast ≥ 4.5:1 and field edges ≥ 3:1 (values in `design/design-system.md`) |
| Localisation | The site's locale is `vi-VN`; prices are written in Vietnamese đồng with a thousands separator (330.000 ₫); the roast date is shown as a date |
| Performance | The home page shows its hero photograph and text within 3 s at 1.6 Mbps with an empty cache |
| Privacy | The public site never shows a customer's name, phone, address or note |

## 7. Dependencies and assumptions

- **Depends on:** `data` for the beans, origins, reviews, team, questions and terms; `orders` for placing orders and monthly deliveries; `auth` for the management gate; Agent Team's site inbox for the contact form.
- **Assumption:** the words on the site are edited by the owner in the Studio (`content.json`); this SRS quotes them as they read today, and a changed word does not change a requirement.

| Open question | Proposed default | Who decides |
|---|---|---|
| What the Beans page shows if beans cannot be fetched | The design draws no error state; the data layer (`DATA-006`) reports the failure and no new screen is added | Stakeholder |
| Is the contact form's message field required | As designed: only name and "Phone or email" are required | Stakeholder |

## 8. Traceability

| Plan item | Requirement ids | Test cases |
|---|---|---|
| The site as designed | SITE-001, SITE-002, SITE-003, SITE-004, SITE-005, SITE-006, SITE-007, SITE-008, SITE-009, SITE-010, SITE-011, SITE-012 | `test-cases/the-site-as-designed.md` |
