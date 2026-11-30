# Design System — Hạt Mộc Roastery

> Source of truth: the approved design in `code/frontend/src` (template "Clay").
> Every value below is extracted from it. Colours are named by their token in
> `src/theme.css`, which is where their value lives; the owner may change the
> palette and the words in the Studio, so a hex shown here is what it reads today.
> Words are addressed by their `content.json` key, never copied.

Last updated: 2026-11-30

## 1. Foundations

### 1.1 Color

Tailwind names each token in `src/index.css` (`bg-ground`, `text-ink`, `bg-accent`, `border-line`, `border-field`…). Components never write a hex.

**Palette — the four the owner can change, plus the cream partner**

| Token | Value today | Used for |
|---|---|---|
| `--ground` | `#FFFFFF` | Page background |
| `--surface` | `#EBE2D9` | Cream: footer, quiet button, chips, origin tag |
| `--ink` | `#33271B` | Body text, headings |
| `--ink-soft` | `#6E5E4C` | Secondary text, captions, labels |
| `--accent` | `#815F3A` | Pressed/primary action (brown button, chosen chip, call button) |
| `--accent-ink` | `#FFF4E0` | Text on `--accent` |

**Derived and fixed tokens**

| Token | Value today | Used for |
|---|---|---|
| `--line` | `rgba(51,39,27,0.14)` | Hairline between sections, card and header borders |
| `--field-line` (`border-field`) | `rgba(51,39,27,0.45)` | Edge of a form field; must stay ≥ 3:1 on `--ground` |
| `--wash` | 6% `--ink` mixed into `--surface` | Selected/hovered quiet fill |
| `--danger` / `--danger-ink` | `#B42318` / `#FFFFFF` | Destructive action, failed field only |
| `--accent-soft` | `#EDE2D2` | The monthly-delivery band on the home page |
| `--product-ground` / `--product-ground-ink` | `#F1F1EF` / `#6E5E4C` | Tile behind a product photograph and its placeholder caption |
| `--picture-ground` / `--picture-ink` | `--surface` / `--ink-soft` | Placeholder `<Picture>` block |
| `--on-photo` | `#FAEAD3` | Cream type laid on a photograph (never white) |
| `--photo-deep` | `#56412E` | A photo band with no photograph yet |
| `--scrim` | `rgba(40,28,18,0.62)` | Darkening under type on a photograph |
| `--pill-dark` / `--pill-light` | `#352818` / `#FFFFFF` | Buttons sitting on a photograph |
| `--roast-light` / `--roast-medium` / `--roast-dark` | `#B98A5C` / `#7E5130` / `#3A2414` | Roast-scale dots, by roast |
| `--roast-empty` | `rgba(51,39,27,0.16)` | Unfilled roast dot |

**Management area scope.** `[data-dashboard]` re-points the palette tokens to a fixed neutral set (slate ground/ink, blue `--accent` `#2563EB`), a 6px/4px radius and lighter shadows, for every `/admin` page except sign-in. It is a fixed tool look, not a second mode: the public site has one mode (`color-scheme: light`). It keeps the owner's typefaces.

#### Contrast audit

| Foreground | Background | Ratio | Passes |
|---|---|---|---|
| `--ink` | `--ground` | 14.5:1 | AAA |
| `--ink` | `--surface` | 11.3:1 | AAA |
| `--ink-soft` | `--ground` | 6.2:1 | AA |
| `--ink-soft` | `--surface` | 4.9:1 | AA |
| `--ink-soft` | `--product-ground` | 5.5:1 | AA |
| `--accent-ink` | `--accent` | 5.3:1 | AA |
| `--danger-ink` | `--danger` | 6.6:1 | AA |
| `--field-line` edge | `--ground` | ≈ 3.2:1 | AA (UI border, ≥ 3:1) |

### 1.2 Spacing

Base unit 4px. Tailwind's spacing scale is this scale (`p-4` = `--space-4`).

| Token | Value |
|---|---|
| `--space-1` | 4px |
| `--space-2` | 8px |
| `--space-3` | 12px |
| `--space-4` | 16px |
| `--space-6` | 24px |
| `--space-8` | 32px |
| `--space-12` | 48px |
| `--space-16` | 64px |

Page gutter: `--gutter` = `clamp(20px, 5.5vw, 72px)`. Footer top margin `mt-24`; footer inner padding `py-14`.

### 1.3 Typography

- Headings (h1–h3): `--font-display` = Fraunces, serif fallback `system-ui, sans-serif`.
- Body: `--font-body` = Inter, fallback `sans-serif`. Body is 17px / 1.6.
- Mono: none used.

| Token | Size | Line height | Weight | Used for |
|---|---|---|---|---|
| `--size-h1` | `clamp(2.25rem, 3.9vw, 3.5rem)` (36–56px) | 1.04 | `--weight-display` | h1 |
| `--size-h2` | `clamp(1.75rem, 2.8vw, 2.5rem)` (28–40px) | 1.1 (SectionHead) | `--weight-display` | h2, `SectionHead` title |
| `text-3xl` (serif) | 30px | | 600 | Footer name, mobile menu links |
| `text-2xl` | 24px | | 600, tabular-nums | Price on a card |
| `text-xl`/`text-2xl` serif | 20/24px | | 600 | Header name (lg up) |
| `text-lg` | 18px | | 400 | Search input, form sent message |
| `text-base` | 16px | | 500 | Product name on card |
| `text-sm` | 14px | | 400/500 | Buttons, nav, secondary text, footer |
| `text-xs` | 12px | | 400/500 | Roast word, labels (uppercase, `tracking-wider`) |
| `text-[0.6875rem]` | 11px | | 400 | Origin tag |

| Token | Value | Used for |
|---|---|---|
| `--weight-display` | 600 | h1–h3 (set in base layer; Tailwind preflight does not make them bold) |
| body weight | 400 | Running text |
| medium | 500 (`font-medium`) | Buttons, chips, card name, footer column heads |
| `--tracking-display` | -0.02em | h1–h3 |
| label tracking | `tracking-wider` | Uppercase small labels (filters, variant legends) |

Headings are used in order: h1 per page, h2 per band (`SectionHead`).

### 1.4 Radius, border, shadow, motion

| Token | Value | Used for |
|---|---|---|
| `--radius` | 12px | Cards, panels |
| `--radius-sm` | 8px | Buttons, chips |
| `--radius-pill` | 999px | Icon buttons, dock buttons, origin tag, roast dots, cart count |
| (Tailwind `rounded`) | 4px | Form fields, quantity stepper, variant chips, map |
| border width | 1px | Hairlines, fields, chips |
| `--shadow-sm` | `0 1px 2px rgba(27,25,23,.06)` | Resting surfaces |
| `--shadow-md` | `0 8px 24px -12px rgba(27,25,23,.25)` | Search bar under header on desktop |
| `shadow-lg` | Tailwind default | ContactDock buttons only |
| `--duration-fast` | 120ms | Hover, focus |
| `--duration-base` | 220ms | Panels |
| `--ease-out` | `cubic-bezier(0.2,0.7,0.2,1)` | Transitions |

Motion level is **lively** (`<html data-motion>` set by `src/motion`): on a product card the photograph scales to 1.05 over 0.6s on hover and swaps to its second picture (0.35s fade). Hover on buttons is `opacity-90`; links underline with 4px offset.

### 1.5 Layout and breakpoints

Tailwind's default breakpoints are used; the shop uses `md` 768px and `lg` 1024px. Below `lg`: hamburger menu, ContactDock, filter groups fold, footer pads by `--dock-space`.

| Name | Min width | Container | Notes |
|---|---|---|---|
| base | 0 | full width, `--gutter` | one column |
| `md` | 768px | | footer 2 columns |
| `lg` | 1024px | `--page` 1424px max (`max-w-page`) | inline nav, footer `4fr 2fr 2fr 3fr`, dock hidden |

`--header-h` 72px. `--dock-space` = 88px + safe-area inset.

Z-index scale actually used:

| Layer | Value |
|---|---|
| Base | 0 |
| Header (and home header over hero) | 20 |
| ContactDock | 50 |
| Search overlay (portalled) | 60 |

## 2. Components

Components live in `src/components/`. Only the shared, reusable ones the shop is built from are recorded; the management kit (`components/ui`, `components/admin`, `DashboardLayout`, `DataTable`, `TableFilters`) follows `[data-dashboard]` and the shadcn/ui defaults it ships with.

### 2.1 Buttons (`cream` and `brown`, exported from `ProductCard.tsx`)

**Purpose** — the pair on a product: cream = quiet action (add to bag), brown = the pressed action (buy now, search go). One brown per group.

**Anatomy** — `[label]`, centred, no icon.

| Variant | Tokens | When to use |
|---|---|---|
| Cream | `bg-surface text-ink` | Secondary: `home.add` |
| Brown | `bg-accent text-accent-ink` | Primary: `home.buy`, search go |
| Sold out | `bg-ground text-ink-soft`, `border-line` | Replaces the pair: `home.sold_out`, links to the product |

**Sizes** — one: `px-5 py-2.5`, `text-sm font-medium`, `--radius-sm`.

| State | Visual change | Tokens |
|---|---|---|
| Default | filled as per variant | above |
| Hover | `opacity-90` | |

**Accessibility** — native `button`/`a`. Focus uses the browser default ring (see 4).

### 2.2 ProductCard

**Purpose** — one bean in a grid or row.

**Anatomy** — `ProductImage` (1:1, pale tile) → name → price (`text-2xl`) with origin tag at right → flavour notes → `RoastScale` → button pair.

| State | Visual change | Tokens |
|---|---|---|
| Default | as anatomy | `--product-ground`, `--ink`, `--ink-soft` |
| Hover | name underlines; photograph scales 1.05 and swaps to second picture (lively) | |
| Sold out | pair replaced by one sold-out button | see 2.1 |

### 2.3 ProductImage

**Purpose** — a product photograph on the pale tile; seen as the tile until the photo loads. Optional second picture on hover. State: `default`.

### 2.4 RoastScale

**Purpose** — "how dark" on every card and bean page. Three 8px dots, filled up to the roast (light 1, medium 2, dark 3) in `--roast-*`, unfilled `--roast-empty`, then the roast word (`pages.shop.roasts.*`) in `text-xs text-ink-soft`. Screen readers get one `aria-label`. State: `default`.

### 2.5 Chips (bag size, grind)

**Purpose** — one choice among a few, a radio group; each chip may carry a price line (`sub`). Used for bag size (250g/500g) and grind (phin, pour-over, espresso, whole beans).

| State | Visual change | Tokens |
|---|---|---|
| Default | `border-line bg-ground text-ink` | |
| Hover | `border-accent` | |
| Selected | `bg-accent text-accent-ink border-accent` | |
| Disabled | `opacity-50`, not-allowed cursor | |

Min height 44px, `px-4 py-2`, `--radius-sm`, `text-sm font-medium`; `sub` is `text-xs tabular-nums`. Can clear on re-press when `allowNone` (filters). `role="radiogroup"` / `role="radio"` with `aria-checked`.

### 2.6 VariantPicker

**Purpose** — same job as Chips, with a plain label; selected is inverted ink.

| State | Visual change | Tokens |
|---|---|---|
| Default | `border-line text-ink` | |
| Hover | `border-ink` | |
| Selected | `bg-ink text-ground border-ink` | |
| Disabled (unavailable) | `text-ink-soft`, line-through, not-allowed | |

Legend: `text-xs uppercase tracking-wider text-ink-soft`. Min width 44px. Renders nothing with no options.

### 2.7 QuantityStepper

**Purpose** — how many: minus, number, plus, clamped to min 1 and stock.

| State | Visual change | Tokens |
|---|---|---|
| Default | bordered group, `rounded`, `border-line` | |
| Disabled (at min or max) | that button turns `text-ink-soft` | |

Buttons have `aria-label` ("One fewer"/"One more"); the number is `aria-live="polite"`. Hit area `p-2.5` around a 16px icon.

### 2.8 FilterRail

**Purpose** — what the shop is narrowed by (origin, roast, price), down the left on `lg`. Choices live in the address bar, so a filtered list is a link.

**Anatomy** — per group: uppercase `text-xs` heading with a count of ticked boxes → checkbox list (`size-4`, `border-field`, `accent-[var(--accent)]`) → "clear all" underlined link when filtering.

| State | Visual change | Tokens |
|---|---|---|
| Default | groups open on `lg`; folded `<details>` below 1024px | |
| Filtering | count beside group heading; clear-all link shown | `--ink`, `--ink-soft` |

A group with fewer than two options is not drawn.

### 2.9 SiteHeader (with MobileMenu, MenuToggle, CartDrawer, search)

**Purpose** — the row on every public page. Home draws it over the hero in `--on-photo`; elsewhere brown ink on `--ground` with a `--line` hairline.

**Anatomy** — `[LogoMark + name (Fraunces)] [nav links (lg)] [search] [account (lg)] [bag with count] [menu toggle (below lg)]`. Icon buttons are 40×40 round. Nav links: `text-sm`, underline on hover.

| State | Visual change | Tokens |
|---|---|---|
| Default | as above | |
| Hover | links underline; icons `opacity-80` | |
| Bag has items | count badge on the bag icon (`bg-surface text-ink`, pill) | |
| Search open | full-screen overlay on mobile, bar under header on desktop; input autofocused | `--ground`, `--shadow-md`, z 60 |
| Menu open | MobileMenu panel with serif `text-3xl` links | |
| Bag open | CartDrawer (title, lines, subtotal, pay button, empty message) | |

**Accessibility** — icon buttons carry `aria-label` from `header.*`; search toggle has `aria-expanded`; `nav aria-label="Main"`.

### 2.10 SiteFooter

**Purpose** — cream band (`--surface`) at the foot: mark and name, `footer.line`, Zalo icon button, origins list, help links, and the owner's address, hours, phone, email with icons, then photo credits. Links `text-ink-soft`, hover `text-ink`. State: `default` (links gain colour on hover).

### 2.11 ContactDock

**Purpose** — call and Zalo within reach on a phone: two 56px round buttons fixed bottom right below 1024px (`z-50`, `shadow-lg`, 16px offset + safe area). Call is `--accent`; Zalo is `--surface` with a `--line` ring. Each shows only if its number is in `contact.phone` / `contact.zalo`. Call links `tel:`, Zalo opens `zalo.me/<number>`. Aria-labels from `contact.dock.*`. State: `default`.

### 2.12 ContactForm

**Purpose** — name, phone or email (`reply_to`), message; reaches the owner in Agent Team. Words are `contact.form.*`.

**Anatomy** — labelled fields (`text-sm`, label `text-ink-soft`), hidden honeypot field `website`, submit (`bg-accent text-accent-ink`, `px-6 py-3`, `rounded`). Fields: `rounded border-field bg-ground px-4 py-3`.

| State | Visual change | Tokens |
|---|---|---|
| Default (idle) | as anatomy | |
| Sending | submit label becomes `contact.form.sending`, disabled at 60% opacity | |
| Sent | form replaced by `contact.form.sent` (`text-lg`) | |
| Failed | message line (`role="alert"`) above the button | `--ink` |

When the site is offline (`canSend` false) `contact.form.offline` shows in `--ink-soft`.

### 2.13 MapEmbed

**Purpose** — Google map of `contact.address`, no key; `h-80` by default, full width, `rounded`, no border. Renders nothing without an address. State: `default`.

### 2.14 SectionHead

**Purpose** — centred head of every band: h2 in `--size-h2` and a `text-sm text-ink-soft` line (`{k}.title`, `{k}.line`), max 34rem, 40px below. State: `default`.

### 2.15 Logo / LogoMark

The bean mark drawn in the header (28px) and footer (32px) beside the name. State: `default`.

## 3. Content and formatting

- Voice: warm, plain, a small roastery talking about its beans. Words come from `content.json`; the owner edits them in the Studio.
- Prices: Vietnamese đồng via `formatPrice` (`src/lib/format.ts`), tabular numerals; bag sizes 250g and 500g, each with its own price.
- Dates (roast date) and hours are written as the owner wrote them (`contact.hours`); phone numbers are shown as written and dialled digits-only.
- Capitalisation: sentence case for buttons and headings; uppercase only for small `text-xs` legends and filter headings.
- Payment is cash on delivery; delivery within inner HCMC in 1–2 days.
- Empty and error messages say what is missing and the next step (e.g. `pages.bag.empty_title`); a failed form shows the server's message.

## 4. Known deviations

| Where | Deviation | Why it stands | Follow-up |
|---|---|---|---|
| Interactive controls (buttons, chips, links, inputs) | No explicit focus-visible ring is drawn; they rely on the browser default. The search input uses `outline-none` with no replacement ring. | Approved as built | Add a focus token and ring in a later story |
| Chips, VariantPicker, QuantityStepper, ContactForm submit | No distinct active/pressed state; ContactForm submit has no hover | Approved as built | None |
| `rounded` (4px), `rounded-full`, `text-[0.6875rem]`, `text-[0.625rem]` | Radius and sizes outside the `--radius*` scale and type ramp | Small controls and tags | Move to tokens if the owner asks |
| ContactDock | `shadow-lg` is a Tailwind default, not a `--shadow-*` token | Floating layer | None |
| Pills | `rounded-full` on icon buttons, dock and tags | Used only for pills, avatars and tags, which the guidance allows | None |
| Form field edge | `--field-line` at 45% brown on white ≈ 3.2:1, near the 3:1 floor | Passes | Keep ≥ 3:1 if palette changes |
| Header over hero | Cream text over the photograph relies on `--scrim` and a text shadow | Scrim is drawn | Check contrast if the photograph changes |
| Management area | Uses a fixed slate/blue palette unrelated to the brand | Deliberate; a tool look | None |

Checked against `references/ai-defaults.md`: no purple/indigo, no gradient decoration, no emoji as icons (an `Icon` set is used), no heavy shadows, no filler copy.

## 5. Change log

| Date | Change | Design PR |
|---|---|---|
| 2026-11-30 | First version, extracted from the design awaiting approval | #1 |
