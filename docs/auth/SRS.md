# SRS — Auth (owner and admin sign-in)

Module: `auth`
Design: [View the approved design](http://localhost:9403)
Design system: `design/design-system.md`

> Covers the plan items "Owner and admin sign-in" and "Manage admin accounts".
> Customers never have accounts: the brief says "Who signs in: the owner and
> admins only".

## 1. Purpose

The management area shows customers' names, phones and addresses and changes
prices and stock, so only the roastery's own people may enter it. This module
signs the owner and the admins in and out, keeps the session safe, refuses every
management request that has no valid session, and lets the owner add, deactivate
and reset the password of admin accounts. Without it the management area is
either open to everyone or closed to everyone.

## 2. Actors

| Actor | Who they are | What they may do in this module |
|---|---|---|
| Visitor | Anyone not signed in, including customers | Open the sign-in screen and try to sign in; nothing else |
| Admin | A staff account with role `admin` | Sign in and out; use every management screen except admin accounts and "Delivery and terms" |
| Owner | The one account with role `owner` (hello@hatmoc.vn) | Everything an admin may, plus manage admin accounts and edit "Delivery and terms" |

## 3. Scope

**In scope** — the functions specified below, by their plan titles:

- Owner and admin sign-in
- Manage admin accounts

**Out of scope**

- Customer accounts, customer sign-in, "sign in with Google" or any social sign-in — deliberately not built; customers order and subscribe with a phone number only.
- A forgotten-password email flow and an admin changing their own password — not built; the owner resets an admin's password, and the owner's own password is set from the `ADMIN_INITIAL_PASSWORD` secret.
- Two-factor sign-in — not requested.
- What each management screen does once signed in — `admin` and `orders` modules.
- Deleting an admin account — deliberately not built; an account is deactivated, which keeps the record of who it was.

## 4. Functional requirements

### 4.1 Owner and admin sign-in

**Requirement AUTH-001 — Sign in with email and password**

*As the* owner or an admin, *I want to* sign in with my email and password, *so that* I can reach the management area.

Behaviour:

1. The sign-in screen (design: split screen, form at the left, roaster photograph at the right) shows the name "Hạt Mộc Roastery", the title "Welcome back", the line "Sign in to update beans, prices and roast dates, and to see the orders.", an Email field (placeholder `you@example.com`), a Password field (hidden characters), a "Sign in" button and the note "Only the owner and admins have an account."
2. The first start creates one account: email `hello@hatmoc.vn`, role `owner`, whose password is the value of the secret `ADMIN_INITIAL_PASSWORD`, stored only as a salted slow hash. If the account already exists it is not changed. If the secret is empty at first start the service refuses to start the sign-in feature and says why in its log.
3. Pressing "Sign in" (or Enter in either field) with an email that is not empty sends the email and password. The email is compared ignoring case and surrounding spaces.
4. Correct credentials for an active account start a session and the visitor lands on `/admin`.
5. Wrong password, unknown email and a deactivated account all give the same refusal: the message "Email or password is wrong" under the Email field, no session, and the visitor stays on the screen with the email kept and the password cleared.
6. An empty Email shows "An email address is needed" under the field and sends nothing. An empty password is sent and refused like a wrong one.
7. When the visitor is already signed in, the screen shows "Signed in as <email>." with a "Continue" button to `/admin`.
8. While the answer is awaited the "Sign in" button is disabled so a second press sends nothing.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | `ADMIN_INITIAL_PASSWORD` is "S3cret-pass!" and the service starts empty | The service starts | An account hello@hatmoc.vn with role owner exists |
| AC-2 | That account exists | The database row is read | The password is stored as a hash and does not equal "S3cret-pass!" |
| AC-3 | The account exists | The service restarts with another `ADMIN_INITIAL_PASSWORD` | The first password still signs in; the new one does not |
| AC-4 | The sign-in screen shows | The owner enters hello@hatmoc.vn and the right password and presses "Sign in" | `/admin` opens |
| AC-5 | The same | The owner enters " HELLO@hatmoc.vn " and the right password | `/admin` opens |
| AC-6 | The same | The owner enters the right email and a wrong password | "Email or password is wrong" shows under Email, no session starts, the email stays typed and the password is empty |
| AC-7 | The same | A visitor enters an email that has no account | The same message shows as in AC-6 |
| AC-8 | An admin account is deactivated | Its holder enters the right credentials | The same message shows and no session starts |
| AC-9 | The Email field is empty | The visitor presses "Sign in" | "An email address is needed" shows and no request is sent |
| AC-10 | Both fields are filled | The visitor presses Enter in the password field | The form submits |
| AC-11 | The visitor is signed in | `/admin/sign-in` opens | "Signed in as hello@hatmoc.vn." and "Continue" show and Continue opens `/admin` |
| AC-12 | The screen shows | The visitor looks at it | The title, the line, the note and the photograph show as in behaviour 1 |
| AC-13 | A sign-in is being sent | The visitor presses "Sign in" again | No second request is sent |
| AC-14 | The two refusals in AC-6 and AC-7 | Their answers are compared | The status and the message are identical |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Invalid input | Empty email | Behaviour 6 |
| Wrong credentials | Wrong password, unknown email, deactivated account | One identical refusal (behaviour 5), so the screen never tells which was wrong |
| Too many attempts | See AUTH-003 | Refused with a message naming the wait |
| Upstream failure | The service cannot be reached | The message "Email or password is wrong" is not shown; the field shows "Could not sign in. Please try again." and no session starts |

**Data touched**

| Field | Type | Required | Rule |
|---|---|---|---|
| Email | text | yes | Unique, compared ignoring case; the owner's is `hello@hatmoc.vn` |
| Name | text | yes | Shown at the foot of the management menu; the owner's is "Owner" |
| Role | text | yes | `owner` or `admin` |
| Password | secret | yes | Stored only as a salted slow hash; never returned, never logged |
| Status | text | yes | `active` or `deactivated` |

---

**Requirement AUTH-002 — Session, sign-out and the management gate**

*As the* owner or an admin, *I want* to stay signed in while I work and to end the session when I leave, *so that* nobody else can use my browser.

Behaviour:

1. A successful sign-in starts a session kept by the server and carried in a cookie that scripts cannot read, is sent only over a secure connection and is not sent with requests started by other sites. It expires 7 days after sign-in.
2. The site asks the server who is signed in. The answer is the account's email, name and role, or a refusal when nobody is. The existing three names `useSession`, `signIn` and `signOut` keep their meaning: `useSession` gives the signed-in account or none; `signIn` signs in; `signOut` signs out.
3. Every management page except sign-in is behind a gate. While the server is being asked, the gate shows neither the page nor the sign-in screen; when nobody is signed in it redirects to `/admin/sign-in`.
4. The "Sign out" button at the foot of the management menu ends the session at the server and sends the visitor to `/admin/sign-in`. The old cookie is then refused.
5. A session that has expired or been ended makes the next management request answer 401; the site then treats the visitor as signed out and sends them to `/admin/sign-in`.
6. The menu foot shows the account's name and its role.
7. Requests that change data and come from a page on another site are refused.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | The visitor is signed out | `/admin` is opened | The visitor lands on `/admin/sign-in` |
| AC-2 | The visitor is signed out | Each of `/admin/orders`, `/admin/orders/hm-1048`, `/admin/subscriptions`, `/admin/products`, `/admin/products/cau-dat-bourbon`, `/admin/kinds`, `/admin/reviews`, `/admin/team`, `/admin/faqs`, `/admin/settings` is opened | Each lands on `/admin/sign-in` |
| AC-3 | The visitor has signed in | The page is reloaded | The visitor is still signed in |
| AC-4 | The visitor is signed in | The cookie is inspected by script in the page | The session cookie is not readable |
| AC-5 | The visitor is signed in | The cookie's attributes are read | It is marked HttpOnly, Secure and SameSite and expires in 7 days |
| AC-6 | The visitor presses "Sign out" | The answer arrives | `/admin/sign-in` shows |
| AC-7 | The visitor has signed out | A saved copy of the old cookie is sent to the "who am I" request | 401 |
| AC-8 | The visitor has signed out | The browser's Back button is pressed | `/admin/sign-in` shows and no management page shows |
| AC-9 | The session has expired on the server | The owner presses Save on a record | The request answers 401 and the owner lands on `/admin/sign-in` |
| AC-10 | The page is loading | The "who am I" request is pending | Neither a management page nor the sign-in screen is drawn |
| AC-11 | The owner is signed in | The owner looks at the menu foot | The name "Owner" and the role "owner" show |
| AC-12 | The owner is signed in | A page on another site posts a change to a management endpoint | The request is refused and nothing changes |
| AC-13 | Two browsers are signed in as the same account | One signs out | The other stays signed in |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Not permitted | No or ended session | 401 and the gate's redirect |
| Expired | 7 days passed | 401, then redirect |
| Upstream failure | The "who am I" request cannot be answered | The visitor is treated as signed out and lands on `/admin/sign-in` |

**Data touched** — session (account, started at, expires at).

---

**Requirement AUTH-003 — Every management request needs a session; failed attempts are limited**

*As the* owner, *I want* every management endpoint and every private record to refuse a caller without a session, and guessing passwords to be slowed, *so that* customer data and prices are safe.

Behaviour:

1. Every endpoint that writes data, every endpoint of the management area, and the read of orders and monthly deliveries and their private fields (customer, phone, address, note) answer 401 with a JSON message when the request has no valid session. A signed-out caller can never read a private field.
2. An endpoint reserved for the owner answers 403 with a message to an admin's session.
3. After 5 failed sign-ins for one email within 15 minutes, further sign-ins for that email — including with the right password — answer 429 with "Too many attempts. Try again in N minutes." until 15 minutes have passed since the latest failure. The same applies to an email that has no account, so the limit does not show which emails exist. A successful sign-in clears that email's failures.
4. After 20 failed sign-ins from one address within 15 minutes, further sign-ins from it answer 429 in the same way.
5. The sign-in screen shows the 429 message under the Email field.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | Nobody is signed in | `GET orders` is requested | 401 and no order |
| AC-2 | Nobody is signed in | `GET subscriptions` is requested | 401 |
| AC-3 | Nobody is signed in | `POST products` is requested | 401 and no bean is created |
| AC-4 | Nobody is signed in | `PUT shop/hat-moc` is requested | 401 |
| AC-5 | Nobody is signed in | `PATCH orders/hm-1048/status` is requested | 401 |
| AC-6 | An admin is signed in | An owner-only endpoint is requested | 403 |
| AC-7 | An email has 4 failed sign-ins in 15 minutes | A 5th wrong password is sent | The 5th answers as a wrong password (the refusal of AUTH-001) |
| AC-8 | The same email now has 5 failures | The right password is sent | 429 with "Too many attempts. Try again in N minutes." |
| AC-9 | The same | 15 minutes pass since the last failure and the right password is sent | The sign-in succeeds |
| AC-10 | An email has no account and has 5 failures | A sign-in is sent | 429, as for an account that exists |
| AC-11 | An email has 3 failures | A sign-in succeeds | Another wrong password afterwards counts as the first failure |
| AC-12 | One address has 20 failures across emails | A sign-in from it is sent | 429 |
| AC-13 | The 429 is answered | The sign-in screen shows | The message shows under the Email field |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Not permitted | No session | 401 |
| Not permitted | Admin on an owner-only endpoint | 403 |
| Boundary | 4 and 5 failures | The 5th is refused as wrong; from the 6th the lock answers 429 |
| Upstream failure | Not applicable: the limit is decided by the service itself | — |

**Data touched** — failed-attempt counters by email and by address, kept for 15 minutes.

### 4.2 Manage admin accounts

**Requirement AUTH-004 — List and add admin accounts**

*As the* owner, *I want to* see who has an account and add an admin, *so that* staff can help me run the roastery.

Behaviour:

1. A management page `/admin/accounts`, titled "Admin accounts", is added to the menu under "Site", visible only to the owner. It follows the design's list pattern: search box, a status filter (Active, Deactivated), a table of Name, Email, Role, Status, page controls, and "Add".
2. "Add" opens a dialog with Name, Email, and Password (at least 10 characters). It creates an account with role `admin`, status `active`. The new admin can sign in at once.
3. Email must be unique (ignoring case) and look like an address; Name and Password are required. A refusal is shown on the field it concerns.
4. An admin who opens `/admin/accounts` sees "You do not have access to this area"; a request from an admin's session to the accounts endpoints answers 403; a signed-out request answers 401.
5. The owner's row is always listed with role `owner`.
6. The password is never shown, returned or logged after it is typed.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | The owner is signed in | The menu is shown | "Admin accounts" is under "Site" |
| AC-2 | An admin is signed in | The menu is shown | "Admin accounts" and "Delivery and terms" are not in it |
| AC-3 | An admin is signed in | `/admin/accounts` is opened | "You do not have access to this area" shows |
| AC-4 | The owner is signed in | `/admin/accounts` is opened | The owner's row shows with role owner and status Active |
| AC-5 | The Add dialog is open | The owner enters "Lan", "lan@hatmoc.vn" and a 12-character password and presses Add | The list shows Lan as admin, Active |
| AC-6 | Lan has been added | Lan signs in with that email and password | `/admin` opens |
| AC-7 | An account with "lan@hatmoc.vn" exists | The owner adds "LAN@hatmoc.vn" | The dialog shows "That email already has an account" on Email and nothing is added |
| AC-8 | The Add dialog is open | The owner enters a 6-character password | "Use at least 10 characters" shows on Password and nothing is added |
| AC-9 | The Add dialog is open | The owner leaves Name empty | A required message shows on Name and nothing is added |
| AC-10 | The Add dialog is open | The owner enters "not-an-email" | "Enter a valid email address" shows on Email |
| AC-11 | An admin's session | `POST accounts` is requested | 403 |
| AC-12 | Nobody is signed in | `GET accounts` is requested | 401 |
| AC-13 | An account is read through the API | The answer is inspected | No password or hash is in it |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Invalid input | Missing name, bad email, short password | The message on the field; nothing is saved |
| Conflict | The email already has an account | "That email already has an account"; nothing is saved |
| Not permitted | Admin or signed-out | Behaviour 4 |
| Boundary | Password of 9 and 10 characters | 9 is refused, 10 is accepted |

**Data touched**

| Field | Type | Required | Rule |
|---|---|---|---|
| Name | text | yes | 1 to 80 characters |
| Email | text | yes | Valid address, unique ignoring case |
| Password | secret | yes | At least 10 characters; stored as a salted slow hash |
| Role | text | yes | `admin` for added accounts; `owner` only for the seeded account |
| Status | text | yes | `active` on add |

---

**Requirement AUTH-005 — Deactivate and reactivate an admin**

*As the* owner, *I want to* switch an admin's account off when they leave, *so that* they can no longer reach customer data.

Behaviour:

1. The row menu of an admin on `/admin/accounts` has "Deactivate" (for an active account) or "Reactivate" (for a deactivated one) and asks to confirm.
2. Deactivating ends all that admin's sessions at once: their next request answers 401. They cannot sign in until reactivated.
3. The owner's account cannot be deactivated or deleted: its row offers no "Deactivate" and a request to do it answers 409 "The owner account cannot be deactivated."
4. There is no Delete for accounts.
5. Only the owner may do this; an admin's session gets 403.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | Lan is an active admin | The owner presses Deactivate and confirms | Lan's row reads Deactivated |
| AC-2 | Lan is signed in in another browser | The owner deactivates Lan | Lan's next management request answers 401 |
| AC-3 | Lan is deactivated | Lan enters the right credentials | "Email or password is wrong" shows |
| AC-4 | Lan is deactivated | The owner presses Reactivate and confirms | Lan can sign in again |
| AC-5 | The owner's row shows | The owner opens its row menu | There is no Deactivate and no Delete |
| AC-6 | The owner's account | `deactivate` is requested through the API | 409 with the message |
| AC-7 | An admin's session | `deactivate` is requested | 403 |
| AC-8 | The row menu is open | The owner looks at an admin's row | There is no Delete entry |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Not permitted | Admin session | 403 |
| Protected record | Owner account | 409, no change |
| Not found | The account id does not exist | 404 and a message |

**Data touched** — account status; sessions of that account.

---

**Requirement AUTH-006 — Reset an admin's password**

*As the* owner, *I want to* set a new password for an admin who forgot theirs, *so that* they can get back in.

Behaviour:

1. The row menu of an admin has "Reset password", opening a dialog with a New password field (at least 10 characters).
2. Saving replaces the password, ends all that admin's sessions and clears that email's failed-attempt count. The old password no longer works; the new one does.
3. The owner's password cannot be reset here (it is set from the secret); a request answers 409.
4. Only the owner may do this; an admin's session gets 403.

**Acceptance criteria**

| # | Given | When | Then |
|---|---|---|---|
| AC-1 | Lan's password is "old-password-1" | The owner resets it to "new-password-22" | Lan can sign in with the new one and not with the old |
| AC-2 | Lan is signed in elsewhere | The owner resets Lan's password | Lan's old session answers 401 |
| AC-3 | Lan is locked out by failed attempts | The owner resets Lan's password | Lan can sign in at once with the new one |
| AC-4 | The dialog is open | The owner enters 8 characters | "Use at least 10 characters" shows and nothing changes |
| AC-5 | The owner's account | A reset is requested | 409 |
| AC-6 | An admin's session | A reset is requested | 403 |
| AC-7 | The owner's row menu shows | The owner opens it | There is no "Reset password" |

**Failure, boundary and permission behaviour**

| Case | Condition | Expected behaviour |
|---|---|---|
| Invalid input | Password under 10 characters | Message on the field; nothing changes |
| Protected record | Owner account | 409 |
| Not permitted | Admin session | 403 |

**Data touched** — password hash; sessions; failed-attempt count of that account.

## 5. Screens

| Screen | Section in the design | Functions it serves | States that must exist |
|---|---|---|---|
| Sign in | `/admin/sign-in` (split screen, form and roaster photograph) | AUTH-001, AUTH-002, AUTH-003 | default, email message ("An email address is needed"), refusal message under Email, "Signed in as … Continue" |
| Management gate | every `/admin/*` page | AUTH-002 | checking (nothing drawn), signed out (redirect) |
| Admin accounts | **not in the approved design**: built from the design's list screen (search, filter, table, Add, row menu, dialog) | AUTH-004, AUTH-005, AUTH-006 | default |
| Refused area | the design's existing "You do not have access to this area" view | AUTH-004 | default |

## 6. Non-functional requirements

| Area | Requirement |
|---|---|
| Security | Passwords are stored only as salted slow hashes; the session cookie is HttpOnly, Secure and SameSite; a sign-in answer never says whether an email exists |
| Security | After 5 failed attempts for one email within 15 minutes, the 6th attempt answers 429 |
| Availability | The service refuses to enable sign-in when `ADMIN_INITIAL_PASSWORD` is empty on first start, and says so in its log |
| Privacy | Passwords and hashes are never in an answer or a log line |
| Accessibility | The sign-in fields are labelled; the refusal message is announced as an alert |

## 7. Dependencies and assumptions

- **Depends on:** the secret `ADMIN_INITIAL_PASSWORD`, supplied by the owner in the console; the database.
- **Assumption:** one owner account exists and is the only `owner`; there is no second owner.

| Open question | Proposed default | Who decides |
|---|---|---|
| The page "Admin accounts" is not in the approved design | Build it from the design's list pattern and put "Admin accounts" in the menu for the owner only; the owner confirms it when reviewing the story | Stakeholder |
| Can an admin change their own password | No; the owner resets it (AUTH-006) | Stakeholder |
| Session length | 7 days from sign-in, no sliding renewal | Stakeholder |

## 8. Traceability

| Plan item | Requirement ids | Test cases |
|---|---|---|
| Owner and admin sign-in | AUTH-001, AUTH-002, AUTH-003 | `test-cases/owner-and-admin-sign-in.md` |
| Manage admin accounts | AUTH-004, AUTH-005, AUTH-006 | `test-cases/manage-admin-accounts.md` |
