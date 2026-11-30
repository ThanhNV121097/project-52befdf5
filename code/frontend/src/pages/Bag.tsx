import { Link } from "react-router-dom";
import { T, useContent } from "../editable";
import { usePageMeta } from "../seo";
import { useCollection } from "../data";
import { useDemo } from "../lib/demo";
import { lineKey, removeFromCart, setQuantity, useCart } from "../lib/cart";
import { formatPrice } from "../lib/format";
import { EXAMPLE_LINES } from "../lib/mock/orders";
import type { Product } from "../lib/shop";
import BagSummary from "../components/BagSummary";
import Grid from "../components/Grid";
import Icon from "../components/Icon";
import ProductCard, { brown, cream } from "../components/ProductCard";
import ProductImage from "../components/ProductImage";
import QuantityStepper from "../components/QuantityStepper";

/**
 * THE BAG, as a page: a centred head; each line a row to read across — its
 * picture on the cream tile, the name with its size and grind, how many,
 * what it comes to — and at the right, on the cream, what the order comes to
 * with delivery and how far from free delivery, and the pair of buttons.
 * An empty bag shows this week's beans rather than a sentence.
 */
export default function Bag() {
  usePageMeta("pages.bag.title", "pages.bag.description");
  const cart = useCart();
  const demo = useDemo();
  const lines = demo && cart.lines.length === 0 ? EXAMPLE_LINES : cart.lines;
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const remove = useContent("pages.bag.remove");
  const suggestions = useCollection<Product>("products", { where: { status: "live" }, sort: "-roast_date", pageSize: 3 }).items;
  return (
    <div className="pt-12">
      <header className="mx-auto mb-10 max-w-[36rem] text-center">
        <h1 className="text-[length:var(--size-h1)] leading-[1.1] text-ink">
          <T k={lines.length === 0 ? "pages.bag.empty_title" : "pages.bag.heading"} />
          {lines.length > 0 && <span className="ml-3 align-middle font-body text-base tabular-nums text-ink-soft">{count} <T k="pages.bag.bags" /></span>}
        </h1>
        <T k={lines.length === 0 ? "pages.bag.empty" : "pages.bag.line"} as="p" className="mx-auto mt-5 max-w-[30rem] text-sm leading-relaxed text-ink-soft" />
      </header>

      {lines.length === 0 ? (
        <section>
          <Grid count={suggestions.length} max={3} phone={1}>{suggestions.map((p) => <ProductCard key={p.id} product={p} />)}</Grid>
          <p className="mt-12 text-center"><Link to="/shop" className={brown}><T k="pages.bag.browse" /></Link></p>
        </section>
      ) : (
        <section className="flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-14">
          <ul className="min-w-0 flex-1 divide-y divide-line border-y border-line">
            {lines.map((l) => (
              <li key={lineKey(l)} data-testid={`bag-line-${l.id}`} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-5 sm:flex-nowrap">
                <Link to={`/shop/${l.id}`} className="w-24 shrink-0 lg:w-28"><ProductImage src={l.image} alt={l.name} aspect="1/1" /></Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/shop/${l.id}`} className="font-display text-xl font-semibold text-ink hover:underline">{l.name}</Link>
                  {l.variant && <p className="mt-1 text-sm text-ink-soft">{l.variant}</p>}
                  <p className="mt-1 text-sm tabular-nums text-ink-soft">{formatPrice(l.price)}</p>
                </div>
                <QuantityStepper value={l.qty} onChange={(q) => setQuantity(lineKey(l), q)} max={10} />
                <p className="w-28 shrink-0 text-right text-lg font-semibold tabular-nums text-ink">{formatPrice(l.price * l.qty)}</p>
                <button type="button" onClick={() => removeFromCart(lineKey(l))} aria-label={`${remove} ${l.name}`}
                  className="grid h-10 w-10 place-items-center rounded-full text-ink-soft hover:bg-surface hover:text-ink"><Icon name="remove" size={18} /></button>
              </li>
            ))}
          </ul>
          <aside className="rounded bg-surface p-6 lg:sticky lg:top-6 lg:w-96 lg:shrink-0 lg:p-8">
            <BagSummary subtotal={subtotal}>
              <div className="mt-2 flex gap-3">
                <Link to="/shop" className={`flex-1 bg-ground ${cream}`}><T k="pages.bag.keep" /></Link>
                <Link to="/checkout" data-testid="bag-checkout" className={`flex-1 ${brown}`}><T k="pages.bag.checkout" /></Link>
              </div>
              <p className="flex items-center gap-2 text-xs text-ink-soft"><Icon name="cash" size={16} /><T k="pages.checkout.cod_title" /></p>
            </BagSummary>
          </aside>
        </section>
      )}
    </div>
  );
}
