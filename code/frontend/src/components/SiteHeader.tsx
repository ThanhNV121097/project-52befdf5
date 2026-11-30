import { useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { T, useContent, useList } from "../editable";
import { useCart } from "../lib/cart";
import type { NavItem } from "../lib/shop";
import CartDrawer from "./CartDrawer";
import Icon from "./Icon";
import LogoMark from "./LogoMark";
import MenuToggle from "./MenuToggle";
import MobileMenu from "./MobileMenu";

/**
 * THE HEADER: the bean mark and the name in the serif at the left, the links
 * in the middle, and search, the owner's sign-in and the bag as plain icons
 * at the right.
 *
 * Drawn two ways by one component. On the home page it lies ACROSS THE TOP OF
 * THE HERO PHOTOGRAPH (`over`), in cream; everywhere else it is the same row
 * in brown ink on white, with a hairline under it. The magnifier opens a
 * search row under it that goes to the beans, filtered by what was typed.
 */
export default function SiteHeader({ over = false }: { over?: boolean }) {
  const name = useContent("site.name");
  const searchLabel = useContent("header.search");
  const placeholder = useContent("header.search_placeholder");
  const closeSearch = useContent("header.search_close");
  const accountLabel = useContent("header.account");
  const bagLabel = useContent("header.bag");
  const links = useList<NavItem>("nav.links");
  const { count } = useCart();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [bag, setBag] = useState(false);
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState("");
  const go = (e: FormEvent) => {
    e.preventDefault();
    setSearching(false);
    navigate(q.trim() ? `/shop?q=${encodeURIComponent(q.trim())}` : "/shop");
  };
  const icon = "grid h-10 w-10 place-items-center rounded-full hover:opacity-80";
  return (
    <header className={over ? "absolute inset-x-0 top-0 z-20 text-[var(--on-photo)] [text-shadow:0_1px_12px_var(--scrim)]" : "relative z-20 border-b border-line bg-ground text-ink"}>
      <div className="mx-auto flex h-[var(--header-h)] max-w-page items-center gap-8 px-[var(--gutter)]">
        <Link to="/" aria-label={name} className="flex shrink-0 items-center gap-2 font-display text-xl font-semibold tracking-tight lg:text-2xl">
          <LogoMark className="h-7 w-7" />
          <T k="site.name" />
        </Link>
        <nav aria-label="Main" className="mx-auto hidden items-center gap-8 text-sm lg:flex">
          {links.map((l, i) => (
            <Link key={l.href} to={l.href} className="whitespace-nowrap underline-offset-4 hover:underline"><T k={`nav.links.${i}.label`} /></Link>
          ))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-1 lg:ml-0">
          <button type="button" aria-label={searchLabel} aria-expanded={searching} data-testid="open-search" onClick={() => setSearching((s) => !s)} className={icon}>
            <Icon name="search" size={20} />
          </button>
          <Link to="/admin" aria-label={accountLabel} className={`${icon} hidden lg:grid`}><Icon name="account" size={20} /></Link>
          <button type="button" onClick={() => setBag(true)} data-testid="open-bag" aria-label={bagLabel} className={`relative ${icon}`}>
            <Icon name="cart" size={20} />
            {count > 0 && (
              <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-surface px-1 text-[0.625rem] tabular-nums text-ink">{count}</span>
            )}
          </button>
          <MenuToggle open={menu} onToggle={() => setMenu((o) => !o)} className={`lg:hidden ${over ? "text-[var(--on-photo)]! hover:bg-transparent!" : ""}`} />
        </div>
      </div>

      {searching && createPortal(
        <form role="search" onSubmit={go} className="fixed inset-0 z-[60] bg-ground text-ink lg:bottom-auto lg:border-b lg:border-line lg:shadow-[var(--shadow-md)]">
          <div className="mx-auto flex max-w-page items-center gap-3 px-[var(--gutter)] py-5">
            <Icon name="search" size={20} className="text-ink-soft" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={searchLabel}
              data-testid="search-input" className="min-w-0 flex-1 appearance-none bg-transparent py-2 text-lg text-ink outline-none placeholder:text-ink-soft" />
            <button type="submit" className="whitespace-nowrap rounded-[var(--radius-sm)] bg-accent px-5 py-2.5 text-sm font-medium text-accent-ink"><T k="header.search_go" /></button>
            <button type="button" aria-label={closeSearch} onClick={() => setSearching(false)} className="grid h-10 w-10 place-items-center text-ink-soft hover:text-ink"><Icon name="close" size={20} /></button>
          </div>
        </form>,
        document.body,
      )}

      <MobileMenu open={menu} onClose={() => setMenu(false)}>
        <nav className="flex flex-col gap-5 font-display text-3xl text-ink" aria-label="Main">
          {links.map((l, i) => (
            <Link key={l.href} to={l.href} onClick={() => setMenu(false)}><T k={`nav.links.${i}.label`} /></Link>
          ))}
          <Link to="/bag" onClick={() => setMenu(false)}><T k="footer.bag" /></Link>
          <Link to="/admin" onClick={() => setMenu(false)} className="font-body text-base text-ink-soft"><T k="header.account" /></Link>
        </nav>
      </MobileMenu>

      <CartDrawer open={bag} onClose={() => setBag(false)} checkout="/checkout"
        title={<T k="pages.bag.heading" />} empty={<T k="pages.bag.empty_title" />}
        pay={<T k="pages.bag.drawer_pay" />} totalLabel={<T k="pages.bag.subtotal" />} />
    </header>
  );
}
