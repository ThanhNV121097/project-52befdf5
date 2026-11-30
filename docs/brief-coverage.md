# Brief coverage — Hạt Mộc Roastery

Every line of the owner's form, quoted as the brief writes it, and the
requirement ids that meet it. Ids are `{MODULE}-NNN`; the files are
`docs/{module}/SRS.md`.

## WHAT IT MUST DO

| Brief line | Requirement ids |
|---|---|
| show what is offered — the menu, the products, the services — with prices | SITE-001, SITE-004, SITE-005, DATA-001, DATA-002, DATA-006, ADMIN-001 |
| a cart and online ordering | SITE-006, SITE-007, SITE-008, ORDERS-001, ORDERS-002, ORDERS-003 |
| an admin area where the owner manages the content and the records | SITE-012, AUTH-001, AUTH-002, AUTH-003, AUTH-004, AUTH-005, AUTH-006, ADMIN-001, ADMIN-002, ADMIN-003, ADMIN-004, ADMIN-005, ADMIN-006, ORDERS-005, ORDERS-006, ORDERS-007, ORDERS-008 |
| search across the site, with filters | SITE-002, SITE-004, DATA-003, DATA-006 |
| a way to call or message | SITE-003, SITE-008, SITE-011 |
| the address on a map, and the opening hours | SITE-003, SITE-011 |
| who is behind it: the story, the team, what customers say | SITE-010, SITE-001, ADMIN-003 |
| Chọn độ xay theo cách pha: phin, pour-over, espresso hoặc nguyên hạt (in the owner's words) | SITE-005, SITE-006, SITE-009, ORDERS-001, ORDERS-004 |
| Đăng ký giao cà phê định kỳ mỗi tháng (in the owner's words) | SITE-009, ORDERS-004, ORDERS-007, ORDERS-009 |

## WHAT THE FEATURES NEED

| Brief line | Requirement ids |
|---|---|
| People pay by: cash on delivery. | SITE-006, SITE-007, SITE-008, ORDERS-001, ORDERS-004, ORDERS-009 |
| Who signs in: the owner and admins only. | AUTH-001, AUTH-002, AUTH-003, AUTH-004, AUTH-005, AUTH-006, DATA-005 |

## HOW CUSTOMERS GET IN TOUCH

| Brief line | Requirement ids |
|---|---|
| a phone call — a button that dials the number, always within reach on a phone | SITE-003, SITE-011, SITE-008 |
| a Zalo message — a button that opens a chat with the business's Zalo | SITE-003, SITE-011, SITE-008, SITE-009 |
| a message form on the site — name, phone or email, message; the owner reads what is sent in Agent Team | SITE-011 |

## THE OWNER'S OWN DETAILS

| Brief line | Requirement ids |
|---|---|
| Phone: 0912345678 | SITE-003, SITE-011 |
| Zalo: 0912345678 | SITE-003, SITE-011 |
| Email: hello@hatmoc.vn | SITE-003, SITE-011, AUTH-001 |
| Address: 45 Trần Quốc Thảo, Phường 7, Quận 3, TP.HCM | SITE-003, SITE-011 |
| Opening hours: 7:00–19:00, thứ Hai đến thứ Bảy | SITE-003, SITE-011 |

`data/owner/` does not exist in this repository: there are no owner documents
to read beyond the brief.
