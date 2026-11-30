import { Link } from "react-router-dom";
import { T } from "../editable";
import { usePageMeta } from "../seo";
import { useDemo } from "../lib/demo";
import { useCart } from "../lib/cart";
import { formatPrice } from "../lib/format";
import { EXAMPLE_LINES } from "../lib/mock/orders";
import { useTerms } from "../lib/shop";
import BagSummary from "../components/BagSummary";
import Icon from "../components/Icon";
import OrderForm from "../components/OrderForm";
import ProductImage from "../components/ProductImage";

/**
 * CHECKING OUT: a centred head, then who and where and how at the left, and
 * at the right — on the cream, kept in view — every bean being ordered with
 * its picture, and what it all comes to with delivery. Cash on delivery is
 * the only way to pay and is said before the button is pressed.
 */
export default function Checkout() {
  usePageMeta("pages.checkout.title", "pages.checkout.description");
  const cart = useCart();
  const demo = useDemo();
  const terms = useTerms();
  const lines = demo && cart.lines.length === 0 ? EXAMPLE_LINES : cart.lines;
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  return (
    <div className="pt-12">
      <header className="mx-auto mb-12 max-w-[36rem] text-center">
        <T k="pages.checkout.heading" as="h1" className="text-[length:var(--size-h1)] leading-[1.1] text-ink" />
        <T k="pages.checkout.line" as="p" className="mx-auto mt-3 max-w-[30rem] text-sm leading-relaxed text-ink-soft" />
      </header>
      <div className="flex flex-col-reverse gap-12 lg:flex-row lg:items-start lg:gap-16">
        <OrderForm lines={lines} className="min-w-0 flex-1" />
        <aside className="rounded bg-surface p-6 lg:sticky lg:top-6 lg:w-[26rem] lg:shrink-0 lg:p-8">
          <T k="pages.checkout.summary" as="h2" className="mb-5 block font-display text-2xl font-semibold text-ink" />
          {lines.length === 0 ? (
            <p className="mb-6 text-sm text-ink-soft"><T k="pages.checkout.empty" /> <Link to="/shop" className="font-medium text-accent underline-offset-4 hover:underline"><T k="pages.bag.browse" /></Link></p>
          ) : (
            <ul className="mb-6 flex flex-col gap-4">
              {lines.map((l) => (
                <li key={`${l.id}-${l.variant ?? ""}`} className="flex items-center gap-4">
                  <div className="relative w-16 shrink-0">
                    <ProductImage src={l.image} alt={l.name} aspect="1/1" />
                    <span className="absolute -right-2 -top-2 grid h-6 min-w-6 place-items-center rounded-full bg-accent px-1 text-xs tabular-nums text-accent-ink">{l.qty}</span>
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-medium text-ink">{l.name}</p>
                    {l.variant && <p className="text-ink-soft">{l.variant}</p>}
                  </div>
                  <span className="shrink-0 text-sm tabular-nums text-ink">{formatPrice(l.price * l.qty)}</span>
                </li>
              ))}
            </ul>
          )}
          <BagSummary subtotal={subtotal}>
            {terms && (
              <p data-record="shop:hat-moc" className="flex items-center gap-2 text-xs text-ink-soft">
                <Icon name="shipping" size={16} /><span><T k="pages.checkout.delivers_in" /> {terms.delivery_days} · {terms.cutoff}</span>
              </p>
            )}
          </BagSummary>
        </aside>
      </div>
    </div>
  );
}
