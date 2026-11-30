import { type ReactNode } from "react";
import { T } from "../editable";
import { formatPrice } from "../lib/format";
import { deliveryFor, useTerms } from "../lib/shop";

/**
 * WHAT THE ORDER COMES TO, said before anybody is asked to commit: the beans,
 * the delivery (with how far from free delivery), and the total to have
 * ready for the courier — set large, figures right-aligned. The bag and the
 * checkout both show it; `children` is where each puts its buttons.
 */
export default function BagSummary({ subtotal, children, title }: { subtotal: number; children?: ReactNode; title?: ReactNode }) {
  const terms = useTerms();
  const delivery = deliveryFor(subtotal, terms);
  const left = terms ? Math.max(0, terms.free_over - subtotal) : 0;
  const share = terms ? Math.min(100, Math.round((subtotal / terms.free_over) * 100)) : 0;
  return (
    <div className="flex flex-col gap-4 text-sm">
      {title}
      <p className="flex items-baseline justify-between"><T k="pages.bag.subtotal" className="text-ink-soft" /><span className="tabular-nums text-ink">{formatPrice(subtotal)}</span></p>
      <p className="flex items-baseline justify-between">
        <T k="pages.bag.delivery" className="text-ink-soft" />
        <span className="tabular-nums text-ink">{delivery === 0 ? <T k="pages.bag.free" /> : formatPrice(delivery)}</span>
      </p>
      {terms && subtotal > 0 && (
        <div>
          <div className="h-1.5 overflow-hidden rounded-full bg-ground" aria-hidden="true">
            <div className="h-full rounded-full bg-accent" style={{ width: `${share}%` }} />
          </div>
          <p className="mt-2 text-xs text-ink-soft">
            {left > 0 ? (<><span className="tabular-nums font-medium text-ink">{formatPrice(left)}</span> <T k="pages.bag.to_free" /></>) : <T k="pages.bag.free_reached" />}
          </p>
        </div>
      )}
      <p className="flex items-baseline justify-between border-t border-line pt-4">
        <T k="pages.bag.total" className="text-ink" />
        <span data-testid="bag-total" className="font-display text-3xl font-semibold tabular-nums text-ink">{formatPrice(subtotal + delivery)}</span>
      </p>
      {children}
    </div>
  );
}
