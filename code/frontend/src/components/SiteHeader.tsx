import { useState } from "react";
import { Link } from "react-router-dom";
import { T, useContent, useList } from "../editable";
import { useCart } from "../lib/cart";
import type { NavItem } from "../lib/shop";
import CartDrawer from "./CartDrawer";
import Icon from "./Icon";
import MenuToggle from "./MenuToggle";
import MobileMenu from "./MobileMenu";

/**
 * THE HEADER: the name in the serif at the left, the links in the middle,
 * and search, the account and the bag as three plain icons at the right.
 *
 * It is drawn two ways and they are one component. On the home page it lies
 * ACROSS THE TOP OF THE HERO PHOTOGRAPH (`over`), in cream — the photograph
 * is the top of the page. On every other page it is the same row in the
 * brown ink on white, with a hairline under it.
 */
export default function SiteHeader({ over = false }: { over?: boolean }) {
  const name = useContent("site.name");
  const searchLabel = useContent("header.search");
  const accountLabel = useContent("header.account");
  const bagLabel = useContent("header.bag");
  const links = useList<NavItem>("nav.links");
  const { count } = useCart();
  const [menu, setMenu] = useState(false);
  const [bag, setBag] = useState(false);
  return (
    <header className={over ? "absolute inset-x-0 top-0 z-20 text-[var(--on-photo)]" : "border-b border-line text-ink"}>
      <div className="mx-auto flex h-[var(--header-h)] max-w-page items-center gap-8 px-[var(--gutter)]">
        <Link to="/" aria-label={name} className="shrink-0 font-display text-2xl font-semibold tracking-tight">
          <T k="site.name" />
        </Link>
        <nav aria-label="Main" className="mx-auto hidden items-center gap-8 text-sm lg:flex">
          {links.map((l, i) => (
            <Link key={l.href} to={l.href} className="underline-offset-4 hover:underline"><T k={`nav.links.${i}.label`} /></Link>
          ))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-5 lg:ml-0">
          <Link to="/shop" aria-label={searchLabel} className="hidden lg:block"><Icon name="search" size={20} /></Link>
          <Link to="/admin" aria-label={accountLabel} className="hidden lg:block"><Icon name="account" size={20} /></Link>
          <button type="button" onClick={() => setBag(true)} data-testid="open-bag" aria-label={bagLabel} className="relative">
            <Icon name="cart" size={20} />
            {count > 0 && (
              <span className="absolute -right-2 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-surface px-1 text-[0.625rem] tabular-nums text-ink">{count}</span>
            )}
          </button>
          <MenuToggle open={menu} onToggle={() => setMenu((o) => !o)} className={`lg:hidden ${over ? "text-[var(--on-photo)]! hover:bg-transparent!" : ""}`} />
        </div>
      </div>

      <MobileMenu open={menu} onClose={() => setMenu(false)}>
        <nav className="flex flex-col gap-5 font-display text-3xl text-ink" aria-label="Main">
          {links.map((l, i) => (
            <Link key={l.href} to={l.href} onClick={() => setMenu(false)}><T k={`nav.links.${i}.label`} /></Link>
          ))}
          <Link to="/admin" onClick={() => setMenu(false)} className="font-body text-base text-ink-soft"><T k="header.account" /></Link>
        </nav>
      </MobileMenu>

      <CartDrawer open={bag} onClose={() => setBag(false)} checkout="/checkout"
        title={<T k="pages.bag.heading" />} empty={<T k="pages.bag.empty" />}
        pay={<T k="pages.bag.drawer_pay" />} totalLabel={<T k="pages.bag.total" />} />
    </header>
  );
}
