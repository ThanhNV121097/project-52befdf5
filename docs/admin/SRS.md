# SRS — Admin (manage beans and site content)

Module: `admin`
Design: [View the approved design](http://localhost:9403)
Design system: `design/design-system.md`

> Covers the plan item "Admin: manage beans and site content". The screens
> already exist in the approved design (`/admin/products`, `/admin/products/:id`,
> `/admin/kinds`, `/admin/reviews`, `/admin/team`, `/admin/faqs`,
> `/admin/settings`) and save into memory; this module makes them save to the
> server. Orders and monthly deliveries are managed in the `orders` module.

## 1. Purpose

The owner's brief: "Chủ xưởng cần trang quản lý để cập nhật hạt, giá, ngày rang"
and "an admin area where the owner manages the content and the records". This
module lets the owner and admins add, edit and delete beans, origins, reviews,
team members and questions, edit the shop's delivery and monthly-delivery terms,
and upload pictures — and makes what they save appear on the public shop after a
reload. Without it the roastery cannot change a price, a roast date or the bags
left without a developer.

## 2. Actors

| Actor | Who they are | What they may do in this module |
|---|---|---|
| Owner | Signed in, role `owner` | Everything below, including "Delivery and terms" |
| Admin | Signed in, role `admin` | Everything below except "Delivery and terms" |
| Visitor | Not signed in | Nothing: every call in this module is refused with 401 |

## 3. Scope

**In scope** — the functions specified below, by their plan titles:

- Admin: manage beans and site content

**Out of scope**

- Orders and monthly deliveries (list, status, overview figures) — `orders` module.
- Signing in, sessions and admin accounts — `auth` module.
- Editing the words and colours of the site (content.json, theme.css) — the owner does that in the Studio, not in the management area.
- Creating or deleting the shop record — there is exactly one (`hat-moc`); it can only be edited.
- Deleting uploaded pictures from storage — a replaced picture's file is left in place; not requested.
- Reading the records for the public site — `data` module.

## 4. Functional requirements

### 4.1 Admin: manage beans and site content

**Requirement ADMIN-001 — Add, edit and delete beans**

*As the* owner or an admin, *I want to* add a bean and update its price, roast date, bags left and status, *so that* the shop shows what is on the shelf this week.

Behaviour:

1. On `/admin/products` "Add" opens a dialog with the bean's fields; on `/admin/products/:id` the same fields are on the tabs Basics (Photograph, Name, Origin, Roast, Process, Price 250 g, Price 500 g, Roasted on, Bags left (250 g), Status), Details (One line under the name, Flavour notes, About this bean, Best for, How we brew it, Altitude, Variety, Grown by) and Pictures (A second picture, A third picture).
2. Required: Name, Origin, Roast, Price 250 g, Price 500 g. Origin must be an origin that exists. Roast is Light, Medium or Dark. Process, if given, is Washed, Natural or Honey. Status is Draft or On sale; a bean added without a status is Draft.
3. Price 250 g and Price 500 g are whole numbers of đồng, 0 or more. Bags left is a whole number, 0 or more. Roasted on, if given, is a real calendar date written 2026-11-27.
4. A new bean gets an id made from its name (accents removed, lower case, hyphens); if that id is taken a number is added. An existing bean's id never changes when it is edited.
5. Saving a bean changes only the fields the person changed, so that bags taken by an order while the form was open are not put back.
6. A draft bean is not on the public shop, home page, search or bean page; an On-sale bean is. A bean at 0 bags left stays listed and shows as sold out.
7. "Delete" (row menu or record page) asks "Delete <name>?" and, on confirming, removes the bean. A bean that a review or a monthly delivery still refers to is not deleted; the page shows an alert "This bean is used by 2 reviews and 1 monthly delivery, so it cannot be deleted. Change or remove them first." with the real counts. Orders already placed keep their own copy of the bean's name, size, price and picture, so they do not block a delete.
8. The list shows picture, Name, Origin, Roast, both prices, Roasted on, Bags left and Status, can be searched, filtered by Status (On sale, Draft) and Roast, sorted and paged.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | The owner is signed in | The owner adds "Test Bean" with origin Cầu Đất, roast Medium, prices 120000 and 230000 | The row appears in the list with status Draft and the id `test-bean` |
| AC-2 | A bean is On sale at price 175000 | The owner sets Price 250 g to 180000 and saves | After a reload the public shop and the bean page show 180.000 ₫ |
| AC-3 | A bean's roast date is 2026-11-20 | The owner sets it to 2026-11-27 and saves | After a reload the bean page shows the new roast date and the Beans page sorts it by "Freshest roast" accordingly |
| AC-4 | A bean has 12 bags | The owner sets Bags left to 0 and saves | After a reload its card shows "Sold out" and its page shows "Sold out — back after the next roast" |
| AC-5 | A bean is On sale | The owner sets Status to Draft and saves | After a reload the bean is absent from `/shop`, from the home page, from search results, and `/shop/<id>` shows "That bean is not on the shelf any more." |
| AC-6 | A draft bean | The owner sets Status to On sale and saves | After a reload it is on `/shop` |
| AC-7 | The Add dialog is open | The owner saves with Name empty | The message "Name is needed" (the design's "<label> is needed") shows on Name and nothing is saved |
| AC-8 | The Add dialog is open | The owner enters Price 250 g of -1 | A message shows on Price 250 g and nothing is saved |
| AC-9 | The Add dialog is open | The owner enters Price 250 g of 0 | The bean is saved |
| AC-10 | The Add dialog is open | The owner enters Bags left 2.5 | A message shows on Bags left and nothing is saved |
| AC-11 | The Add dialog is open | The owner enters Roasted on "2026-02-30" | A message shows on Roasted on and nothing is saved |
| AC-12 | A bean exists | A call names an origin that does not exist | The save is refused with a message on Origin |
| AC-13 | A bean has 10 bags and its form is open | An order takes 2 bags, then the owner saves a changed description | The bean has 8 bags and the new description |
| AC-14 | A bean with a review and a monthly delivery | The owner confirms Delete | The alert with "1 review and 1 monthly delivery" shows and the bean remains |
| AC-15 | A bean with no review and no monthly delivery | The owner confirms Delete | The bean disappears from the list and `/shop/<id>` shows the missing state |
| AC-16 | A bean was ordered in order hm-1048 | The bean is deleted | Order hm-1048 still shows its line with name, size, price and picture |
| AC-17 | "Test Bean" exists | The owner adds another "Test Bean" | Its id is `test-bean-2` |
| AC-18 | A bean's record page | The owner edits and saves | The page shows "Saved." and a reload shows the edit |
| AC-19 | Nobody is signed in | A create, edit or delete is requested | 401 and nothing changes |
| AC-20 | The list shows | The owner filters Status "Draft" | Only draft beans list |
| AC-21 | The list shows | The owner searches "bourbon" | Beans whose text fields contain it list |
| AC-22 | An admin is signed in | The admin edits a bean | The edit is accepted |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Invalid input | A required field is empty, a number is negative or fractional, a date is not real, an option is not one of the choices | The message on that field; nothing is saved |
| Reference | The origin does not exist | Refused with a message on Origin |
| Not found | The bean was deleted while its record page was open | Saving answers 404 and an alert "This bean no longer exists." shows |
| Conflict | Two people edit the same bean | The later save wins for the fields it changed (behaviour 5) |
| Not permitted | Signed out | 401 and the sign-in redirect |
| In use | Delete of a bean a review or monthly delivery refers to | Behaviour 7 |

**Data touched**

| Field | Type | Required | Rule |
|---|---|---|---|
| Photograph, second, third picture | picture address | no | From a picture upload (ADMIN-005) |
| Name | text | yes | 1 to 120 characters |
| Origin | reference | yes | Must exist |
| Roast | choice | yes | light, medium, dark |
| Process | choice | no | washed, natural, honey |
| Price 250 g, Price 500 g | whole đồng | yes | 0 or more |
| Roasted on | date | no | A real date, 2026-11-27 form |
| Bags left (250 g) | whole number | no | 0 or more; empty counts as 0 |
| Status | choice | no | draft, live; draft when omitted |
| One line, About, How we brew it | text | no | Up to 2,000 characters |
| Flavour notes, Best for | list of text | no | Up to 12 entries |
| Altitude, Variety, Grown by | text | no | Up to 120 characters |

---

**Requirement ADMIN-002 — Add, edit and delete origins**

*As the* owner or an admin, *I want to* manage the origins beans are grouped under, *so that* the shop's origin filter and the home page mosaic are right.

Behaviour:

1. `/admin/kinds` lists Photograph, Name, Region and One line about it, with Add, Edit and Delete.
2. Name is required. Photograph, Region and One line are optional.
3. A new origin's id is made from its name as for a bean.
4. An origin that still has beans (draft or on sale) is not deleted; the alert reads "This origin has 4 beans, so it cannot be deleted. Move or delete the beans first." with the real count.
5. An added or edited origin shows on the public Beans filter, the footer's "Origins", the home page mosaic and the origin tag after a reload; a deleted one is gone from them.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | The owner is signed in | The owner adds origin "Brazil" with region "Minas Gerais" | After a reload "Brazil" shows in the Beans origin filter and the footer |
| AC-2 | An origin exists | The owner renames it and saves | After a reload its beans show the new name on their origin tag |
| AC-3 | The Add dialog is open | The owner saves with Name empty | A message shows on Name and nothing is saved |
| AC-4 | An origin has 4 beans | The owner confirms Delete | The alert with "4 beans" shows and the origin remains |
| AC-5 | An origin has no beans | The owner confirms Delete | It disappears from the list and from the public filter after a reload |
| AC-6 | The origin's photograph is replaced | The owner saves | The home page mosaic shows the new photograph after a reload |
| AC-7 | Nobody is signed in | A create, edit or delete is requested | 401 |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Invalid input | Name empty or over 80 characters | Message on Name; nothing saved |
| In use | Beans still use the origin | Behaviour 4 |
| Not permitted | Signed out | 401 |

**Data touched** — origin name (required, 1 to 80 characters), region, one line, picture.

---

**Requirement ADMIN-003 — Add, edit and delete reviews, team members and questions**

*As the* owner or an admin, *I want to* manage what customers say, who is on the team and the questions on the Contact page, *so that* the site tells the truth about the roastery.

Behaviour:

1. `/admin/reviews`: First name and "What they said" are required; District, Stars, Date, Bean are optional. Stars is a whole number from 1 to 5. Date is a real date (2026-11-27 form). Bean, if given, is an existing bean.
2. `/admin/team`: Name is required; Role, "What they do" and "With us since" are optional; "With us since" is a year from 1900 to the current year.
3. `/admin/faqs` ("Questions"): Question and Answer are required.
4. Each has Add, Edit and Delete with the confirmation "Delete <title>?". Deleting needs no other record to be changed.
5. After a reload: a new review shows on the home page, the About page and its bean's Reviews tab, and the average and counts move; a new team member shows on the About page; a new question shows on the Contact page; deleted ones are gone.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | The owner is signed in | The owner adds a review "Mai", 5 stars, text "Great", bean Cầu Đất Bourbon | After a reload the bean's Reviews tab count rises by 1 and the home average is recomputed |
| AC-2 | The Add dialog of reviews is open | The owner enters Stars 6 | A message shows on Stars and nothing is saved |
| AC-3 | The same | The owner enters Stars 0 | A message shows on Stars |
| AC-4 | The same | The owner leaves "What they said" empty | A message shows on that field |
| AC-5 | The same | The owner names a bean that does not exist | A message shows on Bean and nothing is saved |
| AC-6 | A review exists | The owner deletes it | It is gone from the home page, About page and the bean's tab after a reload |
| AC-7 | The Add dialog of team is open | The owner enters Name "Hùng", role "Roaster", since 2021 | After a reload the About page shows a fifth card |
| AC-8 | The same | The owner enters since 2999 | A message shows on "With us since" and nothing is saved |
| AC-9 | The same | The owner leaves Name empty | A message shows on Name |
| AC-10 | The Add dialog of questions is open | The owner enters a question and an answer | After a reload the Contact page lists it |
| AC-11 | The same | The owner leaves the answer empty | A message shows on Answer |
| AC-12 | Nobody is signed in | Any create, edit or delete is requested | 401 |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Invalid input | Required field empty; stars outside 1 to 5; year outside 1900 to the current year; date not real | Message on the field; nothing saved |
| Reference | A review's bean does not exist | Message on Bean |
| Not permitted | Signed out | 401 |

**Data touched** — reviews: first name, district, stars, date, bean, text; team: name, role, line, since; questions: question, answer.

---

**Requirement ADMIN-004 — Edit delivery and terms**

*As the* owner, *I want to* change the delivery fee, the free-delivery amount, the districts and the monthly delivery terms, *so that* checkout and monthly deliveries use my current terms.

Behaviour:

1. `/admin/settings` ("Delivery and terms") is one form in panels — Delivery (Delivery fee, Free delivery from, Delivery time, Order cut-off, Districts we deliver to — one a line), Orders (Cancelling an order, When a bean sells out, Roast days), Monthly (Monthly delivery discount (%), Monthly delivery goes out on day, Pausing and cancelling), Figures (Roasting since, Kilos roasted a week) — with "Save changes".
2. Delivery fee and Free delivery from are whole đồng, 0 or more. Discount is a whole number from 0 to 100. Ship day is a whole number from 1 to 28. Districts holds at least one district after blank lines are dropped and repeats are removed. Roasting since is a year from 1900 to the current year. Kilos a week is a number, 0 or more. Texts are up to 2,000 characters.
3. Only the owner may save it. An admin's session gets 403; the menu entry is not shown to an admin and `/admin/settings` shows "You do not have access to this area" to one. A signed-out request gets 401.
4. After saving, a reload shows the new terms on the public site: checkout and the monthly delivery page offer exactly the saved districts, the bag and checkout use the new fee and threshold, the home and monthly pages show the new discount and ship day.
5. Terms apply to orders and monthly deliveries made after the save; orders already placed keep their own fee and total.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | The owner is signed in | The owner opens the page | The four panels with their labels and the current values show |
| AC-2 | The owner sets Delivery fee to 30000 and saves | A customer reloads the bag with a 200.000 ₫ subtotal | Delivery shows 30.000 ₫ |
| AC-3 | The owner sets Free delivery from to 300000 | A customer's subtotal is 300000 | Delivery shows "Free" |
| AC-4 | The owner removes "Quận 12" from Districts and saves | A customer opens the checkout district choice | "Quận 12" is not offered |
| AC-5 | Districts holds "Quận 1\n\nQuận 1\nQuận 3" | The owner saves | The saved list is "Quận 1" and "Quận 3" |
| AC-6 | The owner empties Districts | The owner saves | A message shows on Districts and nothing is saved |
| AC-7 | The owner enters discount 101 | The owner saves | A message shows on the discount and nothing is saved |
| AC-8 | The owner enters ship day 29 | The owner saves | A message shows on the ship day and nothing is saved |
| AC-9 | The owner enters ship day 28 and discount 0 | The owner saves | The save succeeds |
| AC-10 | An admin is signed in | The admin's menu is shown | "Delivery and terms" is not in it |
| AC-11 | An admin is signed in | `/admin/settings` is opened | "You do not have access to this area" shows |
| AC-12 | An admin's session | The save is requested | 403 and nothing changes |
| AC-13 | An order was placed with fee 25000 | The owner changes the fee to 30000 | The placed order still shows 25000 |
| AC-14 | Nobody is signed in | The save is requested | 401 |
| AC-15 | The save succeeds | The page shows | The notice "Saved." shows |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Invalid input | A number outside its range, empty districts | Message on the field; nothing saved |
| Not permitted | Admin session | 403 |
| Not permitted | Signed out | 401 |
| Not applicable | Create and delete of the shop record | There is one shop record; neither is offered |

**Data touched** — the shop record `hat-moc`: delivery fee, free-delivery amount, delivery time, cut-off, districts, cancel window, sold-out text, roast days, monthly discount, ship day, rules text, founded year, kilos a week.

---

**Requirement ADMIN-005 — Upload a picture**

*As the* owner or an admin, *I want to* choose a picture on my computer for a bean or an origin, *so that* the shop shows my own photographs.

Behaviour:

1. A picture field shows a preview (or an image icon), a button "Choose a picture" ("Replace" once there is one), "Remove" when there is one, and the hint "JPEG, PNG or WebP."
2. Choosing a file uploads it at once. The server accepts a JPEG, PNG or WebP file of at most 5 MB, judged by what the file is and not by its name. On success the field holds the picture's address and the preview shows it. Saving the record stores that address.
3. A file of another kind, or over 5 MB, is refused with "Use a JPEG, PNG or WebP picture of 5 MB or less." under the field; the field keeps its old picture.
4. "Remove" clears the field; saving stores no picture.
5. An uploaded picture is publicly viewable at its address; the file name on the server is made by the server.
6. Only a signed-in person may upload; a signed-out upload answers 401.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | A bean's form is open | The owner chooses a 1 MB JPEG | The preview shows it |
| AC-2 | The same | The owner saves and the public bean page is reloaded | The new picture shows |
| AC-3 | The same | The owner chooses a 5 MB PNG | It is accepted |
| AC-4 | The same | The owner chooses a file one byte over 5 MB | The message under the field shows and the old picture stays |
| AC-5 | The same | The owner chooses a PDF | The message shows and the old picture stays |
| AC-6 | The same | The owner chooses a text file named "photo.jpg" | The message shows |
| AC-7 | A WebP is chosen | The upload finishes | It is accepted |
| AC-8 | A picture is set | The owner presses "Remove" and saves | The bean has no picture and its card shows the placeholder tile |
| AC-9 | Nobody is signed in | An upload is requested | 401 |
| AC-10 | A picture was uploaded | Its address is opened without signing in | The picture shows |
| AC-11 | A file named "../../x.png" is uploaded | The upload is stored | The stored name is made by the server and nothing is written outside the picture folder |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Invalid input | Wrong kind or over 5 MB | Behaviour 3 |
| Not permitted | Signed out | 401 |
| Upstream failure | The upload cannot be stored | The message "The picture could not be uploaded. Please try again." shows under the field and the old picture stays |

**Data touched** — an uploaded picture file; the picture address in a bean's or origin's field.

---

**Requirement ADMIN-006 — The screens save to the server and say how it went**

*As the* owner or an admin, *I want* every save and delete to be real and to tell me whether it worked, *so that* I never believe a change was saved when it was not.

Behaviour:

1. `saveRow` and `deleteRow` keep their names and now call the server. A change shows on the screen only after the server accepted it.
2. While a save is in flight the save button ("Save changes", "Add") is disabled so a second press sends nothing. On success the add dialog closes and the list shows the record; the record page and the terms page show the notice "Saved." and a reload shows the same values.
3. On a refusal the screen stays as it is, keeps what was typed, shows the server's message on the field it concerns, or, when it concerns the whole record (not found, in use, upload failure, server error), as an alert notice at the top of the page or dialog.
4. After a delete the list no longer shows the row; on a record page the owner returns to the list.
5. A 401 sends the visitor to the sign-in screen (`AUTH-002`).
6. Changes persist across reloads and across browsers.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | The Add dialog is filled | The owner presses Add | The button is disabled until the answer arrives |
| AC-2 | The server accepts | The answer arrives | The dialog closes and the row is in the list |
| AC-3 | The server refuses with a field message | The answer arrives | The dialog stays open, keeps what was typed and shows the message on the field |
| AC-4 | The server answers 500 | The answer arrives | An alert "Something went wrong. Nothing was saved." shows and the typed values stay |
| AC-5 | A record page is saved | The server accepts | "Saved." shows and a reload shows the saved values |
| AC-6 | A record is saved in one browser | A second browser opens the same record | It shows the saved values |
| AC-7 | The owner confirms a delete | The server accepts | The row is gone and, on a record page, the list opens |
| AC-8 | The owner confirms a delete | The server refuses because the record is in use | The alert with the server's message shows and the row remains |
| AC-9 | The session has ended | A save is pressed | The visitor lands on `/admin/sign-in` |
| AC-10 | A save fails | The owner presses Save again | The same values are sent again and succeed once the fault is gone |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Upstream failure | The server is unreachable | The alert of AC-4; nothing is shown as saved |
| Not permitted | 401 / 403 | Redirect / the "You do not have access" view |
| Not found | The record was deleted elsewhere | Alert "This record no longer exists." |

**Data touched** — every record the screens above edit.

## 5. Screens

| Screen | Section in the design | Functions it serves | States that must exist |
|---|---|---|---|
| Beans list | `/admin/products` | ADMIN-001, ADMIN-006 | default, empty ("Nothing here yet"), empty filtered ("Nothing matches those filters"), add dialog, edit dialog, delete confirmation, saving, error alert |
| Bean record | `/admin/products/:id` | ADMIN-001, ADMIN-005, ADMIN-006 | default, "Saved." notice, delete confirmation, record missing, saving, error alert |
| Origins list | `/admin/kinds` | ADMIN-002, ADMIN-006 | as Beans list |
| Reviews list | `/admin/reviews` | ADMIN-003, ADMIN-006 | as Beans list |
| Team list | `/admin/team` | ADMIN-003, ADMIN-006 | as Beans list |
| Questions list | `/admin/faqs` | ADMIN-003, ADMIN-006 | as Beans list |
| Delivery and terms | `/admin/settings` | ADMIN-004, ADMIN-006 | default, "Saved." notice, saving, error alert, refused area (admin) |

The states "saving" and "error alert" are required by the plan item; they use the design's own disabled button and its alert notice and add no new layout.

## 6. Non-functional requirements

| Area | Requirement |
|---|---|
| Performance | A save of one record answers within 1 s at p95 on the deployed service; an upload of a 5 MB picture completes within 10 s at 5 Mbps |
| Security | Every call in this module needs a valid session; uploads are judged by content, capped at 5 MB, and stored under server-made names |
| Integrity | A public read after a successful save returns the saved values; a refused save changes nothing |
| Privacy | Not applicable: this module holds no customer data |

## 7. Dependencies and assumptions

- **Depends on:** `auth` for sessions and roles; `data` for reading the records the screens show.
- **Assumption:** a bean added without a status is a Draft, so a half-filled bean is never published by accident.

| Open question | Proposed default | Who decides |
|---|---|---|
| Is a price of 0 allowed on an On-sale bean | Yes, as the plan says "non-negative"; the owner is trusted | Stakeholder |
| Should deleting a picture's old file free storage | No; files are left in place | Stakeholder |

## 8. Traceability

| Plan item | Requirement ids | Test cases |
|---|---|---|
| Admin: manage beans and site content | ADMIN-001, ADMIN-002, ADMIN-003, ADMIN-004, ADMIN-005, ADMIN-006 | `test-cases/admin-manage-beans-and-site-content.md` |
