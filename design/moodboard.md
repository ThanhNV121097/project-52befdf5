# Hạt Mộc Roastery — how a small roastery sits in *Clay*

The owner chose the template **Clay** by looking at it: warm browns and cream,
a soft serif over a plain sans, the goods on pale tiles, every section head
centred. There is no direction left to choose. This file says how *this*
business — a small roastery on Trần Quốc Thảo in District 3 that roasts about
ten beans a week, sells them in 250 g and 500 g bags, grinds to order and takes
cash on delivery — fills that template. (The site never types that figure in:
/shop and /about count the beans on sale in `products.json`, and every rating
and review count is worked out from `reviews.json`, so no two pages can
disagree.)

## What carries what

| Template device | What it holds for Hạt Mộc |
|---|---|
| CREAM PILL (and its brown inverse) | "Shop the beans" on the hero; Add to bag / Buy now everywhere; Call / Zalo on contact |
| ACTION PAIR | Under every bean card: cream **Add to bag** (250 g, whole bean) beside brown **Buy now**; on the bean page, after size and grind are chosen |
| OVERLAID PROMISE CARD | Three tall photographs under the hero: *Roasted Tuesday and Friday*, *Ground for how you brew*, *A bag every month* — and the photo bands that open /subscribe, /about and /contact |
| PRICE ABOVE NAME | Every bean card: the 250 g price large, the origin as a small chip at its right, then the bean's name, then its flavour notes and a three-dot roast scale |
| CENTRED SECTION HEAD | Every band of every public page: a Fraunces heading centred over two short centred lines |
| ROUND ARROW PAIR | Bottom right of the hero photograph (roaster → pour-over → phin) and over the reviews row on the home page |

Section order on the home page follows the template exactly — hero → three
overlaid promise cards → *Roasted this week* (the template's "newly dropped")
as a grid of bean cards with action pairs → the origins as the photograph
mosaic → footer — and adds, after the mosaic, the two things the owner's
brief asks the home page to reach: the monthly delivery band (the template's
one band of soft colour, `--accent-soft`) and what customers say.

## What moved from the template, and why

- **Hues: none moved.** Clay's browns are already the colours of this trade —
  the cream is a light roast, the accent `#815F3A` a medium roast, the ink
  `#33271B` a dark one. Re-tinting them would make a coffee roaster look less
  like coffee. Three tokens were **added**, not moved: `--roast-light`,
  `--roast-medium`, `--roast-dark`, which colour the three dots of the roast
  scale on every card and bean page — the one device that is this business's
  own. `--accent-soft #EDE2D2` is added as the template asks, for the one band.
- **Faces: unchanged** — Fraunces 600 for every heading, Inter 400 for text.
- **Shape, scale, weight, measure: unchanged** (12 px cards, 8 px buttons,
  h1 56 / h2 40 at 1440, 1424 px page).

## What the template has that this build cannot make

The template is one warm studio shoot. Hạt Mộc has supplied no photographs,
so every picture is warm stock (Pixabay) chosen for brown, low light: a drum
roaster, a pour-over, a phin, beans on burlap and in scoops. Each bean's card
shows a different coffee photograph (scoop, jar, phin, iced coffee, cherries)
so twelve bags of the same shape do not read as one product; the second
picture shows how it is brewed. Every one of them is a stand-in until the
owner photographs their own bags.

## Motion (the owner chose *lively*)

The scaffold's `<Motion />` gives every section its arrival. Placed on top:
the hero headline's words rise (`SplitHeading`), the hero photograph drifts
(`motion="parallax"`), "Shop the beans" leans to the pointer
(`data-magnetic`), the bean cards and promise cards tilt under the pointer
(`data-tilt`), the roastery's figures on /about count up (`data-count`), and
the bean page's photograph is looked into under the pointer (`ProductGallery`).
Nothing is pinned or scrubbed; scrolling is native.

## THE PAGES NOBODY DREW

### /shop
- WHO ARRIVES: a regular who knows what they drink, or a newcomer choosing between twelve bags by origin, roast and price.
- THE FIRST SCREEN: the centred head *This week's beans* with the count, a search box and roast chips under it; the filter rail (origin, roast, process, price) at the left and the first row of three bean cards at the right, their prices the largest type on the cards.
- THE LOOK: CENTRED SECTION HEAD over the list; PRICE ABOVE NAME on every card; ACTION PAIR under every card so a bean can be bought without opening it.
- FROM WHAT YOU LOOKED AT: https://baymard.com/mcommerce-usability/benchmark/mobile-page-types/product-list — the count above the list, filters reachable before the first card, enough on each card (price, one line, rating) to choose without opening it. https://coffeeconcept.vn/products/ca-phe-rang-xay-arabica — a roaster's list is narrowed by roast and origin, and every bag names its region and process. https://epicroastery.coffee/en — each card leads with REGION · PROCESS, then the flavour words, then the price: the order a coffee buyer reads in.

### /shop/:id
- WHO ARRIVES: someone deciding on one bean — its taste, how fresh it is, which size, which grind.
- THE FIRST SCREEN: the bean's photograph on its cream tile across the left half; at the right the price set large above the name, the roast date, the flavour notes, the size chips (each with its price), the four grind chips and the action pair — all in view at 1440×790.
- THE LOOK: PRICE ABOVE NAME, here at page size; ACTION PAIR (Add to bag / Buy now); CENTRED SECTION HEAD over *The figures* and over the related row.
- FROM WHAT YOU LOOKED AT: https://baymard.com/mcommerce-usability/benchmark/mobile-page-types/product-page — name, rating and price right beside the picture; the variant choice directly above the add button; delivery promise under it. https://dribbble.com/search/product-page — a narrow column of specifics beside a large picture, thumbnails under the picture. https://coffeeconcept.vn/products/ca-phe-rang-xay-arabica — size and grind are two separate choices, every combination priced; bean type, region, process and roast set out as a list.

### /bag
- WHO ARRIVES: someone with beans chosen, checking size, grind and what delivery will cost.
- THE FIRST SCREEN: the centred head *Your bag*; each line a row with its picture tile, name, size · grind, stepper and price; at the right the cream summary with the delivery fee, how far from free delivery, the total and the action pair.
- THE LOOK: CENTRED SECTION HEAD; ACTION PAIR (Keep browsing / Check out); an empty bag shows three bean cards with PRICE ABOVE NAME instead of a bare sentence.
- FROM WHAT YOU LOOKED AT: https://baymard.com/checkout-usability/benchmark/step-type/cart — the estimated total, delivery included, before checkout; a free-delivery threshold shown as how much is left; the checkout button beside the total.

### /checkout
- WHO ARRIVES: someone placing a cash-on-delivery order to an address in inner HCMC.
- THE FIRST SCREEN: at the left the form in three short groups — who, where (address and district), how you pay (cash on delivery, marked); at the right the order with each bean's picture, delivery fee and the total to have ready.
- THE LOOK: CENTRED SECTION HEAD; ACTION PAIR (Back to bag / Place order); the payment method as a marked option card, not a sentence.
- FROM WHAT YOU LOOKED AT: https://baymard.com/checkout-usability/benchmark/step-type/payment — the payment method chosen from marked options; the order summary kept beside the form. https://dribbble.com/search/checkout-page — two columns, form left, summary right on its own tinted panel, one strong button at its foot.

### /order/:id
- WHO ARRIVES: someone who has just placed an order and wants to know it worked and when it arrives.
- THE FIRST SCREEN: a check and *Order HM-1048 is in* set largest and centred; under it the four steps as one line with where it is now; then the beans ordered with their pictures and the cash total to have ready.
- THE LOOK: CENTRED SECTION HEAD; OVERLAID PROMISE CARD at its foot (*A bag every month* on a photograph, with its button).
- FROM WHAT YOU LOOKED AT: https://baymard.com/checkout-usability/benchmark/step-type/receipt — the answer first and largest; the order number and delivery estimate under it; what was ordered with pictures; one way on.

### /subscribe
- WHO ARRIVES: a regular who wants the same coffee every month without ordering again.
- THE FIRST SCREEN: a photograph band with the serif line laid over its lower half; under it the builder — bean, size, grind, bags a month — with the monthly price set large beside it.
- THE LOOK: OVERLAID PROMISE CARD as the opening band; CENTRED SECTION HEAD over the builder and the rules; ACTION PAIR (Ask on Zalo / Start my delivery).
- FROM WHAT YOU LOOKED AT: https://baymard.com/checkout-usability/benchmark/step-type/payment — what is paid, how and when said before the button; https://dribbble.com/search/checkout-page — the summary kept in view beside the choices.

### /about
- WHO ARRIVES: someone deciding whether this small roastery is the real thing — who roasts, how, and what regulars say.
- THE FIRST SCREEN: the roastery photograph band with the serif headline laid on it, and the story's first paragraph under it.
- THE LOOK: OVERLAID PROMISE CARD as the opening band; CENTRED SECTION HEAD over the story, the process, the team and the reviews; figures that count up.
- FROM WHAT YOU LOOKED AT: https://epicroastery.coffee/en — a roaster tells where it roasts, since when and what it sources before anything else. https://dribbble.com/search/contact-page — the about page that opens on a photograph with the headline on it, then the people.

### /contact
- WHO ARRIVES: a customer who wants to call, message on Zalo, ask by form or find the roastery on Trần Quốc Thảo.
- THE FIRST SCREEN: a photograph band with the serif line on it; under it the five ways to reach the roastery, each with its icon and its button, beside the message form.
- THE LOOK: OVERLAID PROMISE CARD as the band; ACTION PAIR (Call / Message on Zalo); CENTRED SECTION HEAD over the map.
- FROM WHAT YOU LOOKED AT: https://dribbble.com/search/contact-page — the ways to reach set beside the form, not under it; a map or picture of the place.

### /admin/sign-in
- WHO ARRIVES: the owner or an admin opening the shop's own side.
- THE FIRST SCREEN: the scaffold's sign-in screen with the roastery's name and one line on what is inside.
- THE LOOK: none of the public site's devices — the management area is an application in its own neutral palette.
- FROM WHAT YOU LOOKED AT: https://dribbble.com/search/login-page — a short form, the brand above it, and one line on what an account gives.

## COMMITMENTS

1. The home page's first screen is one warm photograph of a drum roaster, full width, with the cream header across its top, a three-line Fraunces headline over its left, a cream "Shop the beans" button under it, and two round dark arrow buttons at its bottom right that turn to the pour-over and phin photographs.
2. Under the hero are three tall photographs side by side — roast days, grind for your brew, monthly delivery — each with its words and one button laid on its lower half and no panel behind them.
3. Every bean card is a pale tile with its photograph, then the 250 g price set large ABOVE the bean's name with the origin as a small chip at its right, a line of flavour notes, a three-dot roast scale, and a cream "Add to bag" beside a brown "Buy now".
4. Every section head on every public page is a Fraunces heading centred over two short centred lines.
5. The origins are a mosaic of photographs — Cầu Đất tall at the left, two stacked at its right, two more beneath — each carrying the origin's name in the serif and a white button.
6. On a bean's own page the grind is chosen from four chips — Phin, Pour-over, Espresso, Whole bean — beside two size chips that each carry their own price, and the large price above the name changes with the size.
7. The monthly delivery band on the home page is the site's one block of soft tan, and on /subscribe the monthly price is set large and recalculates as bean, size, grind and bags are chosen.
8. Lively motion: the hero headline's words rise on load, the hero photograph drifts against the scroll, "Shop the beans" leans to the pointer, the bean cards tilt under the pointer, and the figures on /about count up.
